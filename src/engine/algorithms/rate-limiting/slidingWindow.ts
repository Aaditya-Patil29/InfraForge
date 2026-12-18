export class SlidingWindow {
  private times: number[] = [];
  private first = 0;
  private rate: number;
  constructor(rate: number) {
    this.rate = rate;
  }
  take(now: number): boolean {
    while (
      this.first < this.times.length &&
      this.times[this.first] <= now - 1000
    )
      this.first++;
    if (this.first > 1024) {
      this.times = this.times.slice(this.first);
      this.first = 0;
    }
    if (this.times.length - this.first >= this.rate) return false;
    this.times.push(now);
    return true;
  }
}
