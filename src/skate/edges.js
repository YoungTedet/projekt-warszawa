// Wszystkie krawędzie do ślizgu w mieście: murki, poręcze, ławki, perony i skatepark.
import { readProps, propEdges, readSlabs, slabEdges } from '../data/props.js';
import { zagrodaEdges, hasZagroda } from './zagroda.js';

export const cityEdges = (city) => [...Object.values(city.tiles).flatMap((t) => [...readProps(t.props).flatMap(propEdges), ...readSlabs(t.slabs).flatMap(slabEdges)]), ...(hasZagroda(city.bounds) ? zagrodaEdges() : [])];
