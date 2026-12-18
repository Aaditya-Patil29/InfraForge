export class TokenBucket {
  private tokens: number;
  private time = 0;
  private rate: number;
  constructor(rate: number) {
    this.rate = rate;
    this.tokens = rate;
  }
  take(now: number): boolean {
    this.tokens = Math.min(
      this.rate,
      this.tokens + ((now - this.time) * this.rate) / 1000,
    );
    this.time = now;
    if (this.tokens < 1) return false;
    this.tokens--;
    return true;
  }
}
