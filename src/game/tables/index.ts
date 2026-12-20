// Every Table, in the order the picker shows them.

import { ORIGINAL } from './original';
import { BEGINNER } from './beginner';
import { FLOW } from './flow';
import { CHAOTIC } from './chaotic';
import { BRUTAL } from './brutal';
import type { TableDef } from '../sim/table';

export const TABLES: TableDef[] = [ORIGINAL, BEGINNER, FLOW, CHAOTIC, BRUTAL];

export const tableById = (id: string) => TABLES.find(t => t.id === id) ?? ORIGINAL;
