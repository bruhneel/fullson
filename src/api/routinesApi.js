import { makeResourceApi } from './resource.js';

// /api/routines — { name, source: 'user'|'ai', goal, daysPerWeek, equipment, durationMin?, days: [...] }
export const routinesApi = makeResourceApi('routines', 'routines');
