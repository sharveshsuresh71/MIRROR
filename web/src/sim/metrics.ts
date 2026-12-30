import type { Sample } from './types';

function cell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Long-format CSV: one row per object per sample. Easy to pivot in a spreadsheet
 * or plot with any tool. `names` maps object id to a display name.
 */
export function samplesToCsv(samples: Sample[], names: Record<string, string>): string {
  const lines = ['time_s,object_id,object,x_m,y_m,z_m,speed_mps'];
  for (const s of samples) {
    for (const [id, v] of Object.entries(s.objects)) {
      lines.push(
        [
          s.t.toFixed(4),
          cell(id),
          cell(names[id] ?? id),
          v.x.toFixed(4),
          v.y.toFixed(4),
          v.z.toFixed(4),
          v.speed.toFixed(4),
        ].join(','),
      );
    }
  }
  return lines.join('\n') + '\n';
}
