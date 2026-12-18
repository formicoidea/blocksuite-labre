import type { ViewMeasure } from './view-calculation.js';

export class Measure {
  readonly rowIds: string[] = [];
  private count = 0;
  private value: number | null = null;

  constructor(private readonly operation: ViewMeasure['operation']) {}

  add(rowId: string, value: number | null | undefined): void {
    this.rowIds.push(rowId);
    if (value == null) return;
    this.count++;
    switch (this.operation) {
      case 'min':
        this.value = Math.min(this.value ?? value, value);
        break;
      case 'max':
        this.value = Math.max(this.value ?? value, value);
        break;
      case 'sum':
      case 'average':
        this.value = (this.value ?? 0) + value;
        break;
    }
  }

  get missing(): number {
    return this.operation === 'count-all' ? 0 : this.rowIds.length - this.count;
  }

  result(): number | null {
    if (this.operation === 'count-all') return this.rowIds.length;
    if (this.value == null) return null;
    return this.operation === 'average' ? this.value / this.count : this.value;
  }
}
