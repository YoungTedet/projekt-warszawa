// Identyfikatory zgodne z Katalog.csv. Każdy model zachowuje swoją siatkę i strój.
export const references=[
{"id":"A03","label":"Łucja","group":"Na mieście","photo":"P01/03","base":"f","key":"f-photoac","age":22,"height":166,"top":"track","tc":"#0b3e30","bottom":"baggy","bc":"#273f5e","hair":"long","shade":"#c39f72","extras":"-","print":"aDi"},
{"id":"D16","label":"Radek","group":"Rower","photo":"P04/16","base":"m","key":"m-photoby","age":39,"height":180,"top":"sweatshirt","tc":"#757eb7","bottom":"wide","bc":"#92856b","hair":"short","shade":"#231e16","extras":"cap:sand,moustache,bike:retro","print":"-"},
{"id":"H02","label":"Władka","group":"Babcie","photo":"P05/02","base":"f","key":"f-photocr","age":90,"height":152,"top":"coat","tc":"#565353","bottom":"skirt","bc":"#49343e","hair":"none","shade":"#dedad1","extras":"head:green,round","print":"-"},
]
export const bySource=new Map(references.map(o=>[o.id,o]))
