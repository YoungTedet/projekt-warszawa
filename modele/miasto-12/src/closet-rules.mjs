// The same rules drive the interactive fitting room and the population builder.
// Categories describe the pattern, never the identity of the wearer.
const cuts={
 strap:'B03-top B04-top C06-top D01-top C09-top',
 light:'A01-top A02-top A11-top A13-top B08-top B10-top B11-top C02-top C04-top D09-top D10-top D14-top basic-tee basic-cycling',
 shirt:'A08-shirt A10-shirt B09-shirt C03-shirt C05-shirt D15-shirt G01-shirt G02-shirt G04-shirt H03-top H08-top basic-overshirt',
 knit:'A03-top A06-top A07-top A09-top A10-outer C07-top D16-top G04-outer H03-outer basic-knit basic-track basic-nordic',
 loose:'A12-top A02-outer B07-top basic-street',
 coat:'A01-outer A08-outer C02-outer C04-outer G01-outer H02-top H07-top basic-varsity'
}
const fabrics={
 strap:{bulk:0,sleeve:0},light:{bulk:1,sleeve:1},shirt:{bulk:2,sleeve:2},
 knit:{bulk:3,sleeve:2},loose:{bulk:4,sleeve:2},coat:{bulk:5,sleeve:2}
}
// The catalogue keeps source labels even when a knit has full sleeves
// or a long overshirt is cut for standalone wear.
const longSleeves=new Set(['A01-top','C02-top','C04-top'])
const bulkyInner=new Set(['A10-shirt','G02-shirt','A08-shirt'])
const cutIndex=new Map()
for(const [cut,ids] of Object.entries(cuts))for(const id of ids.split(' '))cutIndex.set(id,cut)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export function cutTraits(id){
 const cut=cutIndex.get(id)??'light'
 return {cut,bulk:bulkyInner.has(id)?4:fabrics[cut].bulk,
  sleeve:longSleeves.has(id)?2:id==='H03-outer'?0:['basic-street','D15-shirt','C05-shirt'].includes(id)?1:fabrics[cut].sleeve}
}

// Relative size changes affect girth by ~13% per unit. Prefer a small
// compression of soft cloth, then distribute the balance to the outer shell.
// Keep these adjustments separate from the chosen size in the save file.
export function layerFit(top,outer){
 const innerSize=top?.size||0,outerSize=outer?.size||0
 const fit={innerSize,outerSize,allowance:0,adjusted:false,compatible:true}
 if(!top||!outer)return fit
 const inner=cutTraits(top.id),shell=cutTraits(outer.id)
 const pressure=.129*(innerSize-outerSize)
 const gap=.074+.019*inner.bulk+(shell.cut==='shirt'?.015:0)
 const need=gap+pressure
 const compression=clamp((need-.115)*.53,0,.104)
 fit.innerSize=clamp(innerSize-compression/.129,-1,1)
 fit.allowance=clamp(need-.129*(innerSize-fit.innerSize),.055,.186)
 fit.adjusted=compression>.001||fit.allowance>.114
 // Generation can re-roll a conflicting cut. A manual selection is always
 // allowed and uses the same bounded fitting compensation.
 fit.compatible=inner.bulk<4&&inner.bulk<=shell.bulk&&need<=.195&&
  !(inner.sleeve>shell.sleeve&&shell.sleeve===1)
 return fit
}

