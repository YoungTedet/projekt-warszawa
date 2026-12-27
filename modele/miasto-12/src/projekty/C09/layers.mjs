import {switches} from '../B03/layers.mjs'
import {mountCord} from './cord.mjs'
export function createLayers(actor){
 mountCord(actor)
 return switches(actor,['bracelets','earrings'])
}
