export interface AdRewardProvider {
  show(placementId: string): Promise<boolean>; // true: ödül hak edildi
  cancel(): void;
}
// Mağaza paketinde gerçek SDK adaptörüyle değiştir. Test: 3 sn geri sayım.
export class SimulatedAdProvider implements AdRewardProvider {
  private stop = false;
  constructor(private onTick: (secondsLeft: number | null) => void) {}
  async show(_placementId: string) {
    this.stop = false;
    for (let s = 3; s > 0 && !this.stop; s--) { this.onTick(s); await new Promise((r) => setTimeout(r, 1000)); }
    this.onTick(null);
    return !this.stop;
  }
  cancel() { this.stop = true; }
}
