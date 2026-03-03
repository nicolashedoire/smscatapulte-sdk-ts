export class SmsCatapulteError extends Error {
  public readonly statusCode: number;
  public readonly type: string;

  constructor(statusCode: number, type: string, message: string) {
    super(message);
    this.name = "SmsCatapulteError";
    this.statusCode = statusCode;
    this.type = type;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
