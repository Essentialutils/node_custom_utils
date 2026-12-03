import { randomInt } from "node:crypto";
import { SerialNum } from "./type/id_utils";

/**
 * Represents a class for generating Snowflake and Unique IDs.
 *
 * Snowflake IDs are unique within a single process. When multiple processes or
 * worker threads generate IDs, each one must use a different machine ID.
 */
export class ID {
  // Unix timestamp for 2021-07-01T00:00:00Z
  private static readonly EPOCH = 1625097600000;

  // Number of bits for the machine ID and sequence number
  private static readonly MACHINE_ID_BITS = 5;
  private static readonly SEQUENCE_BITS = 12;

  // Maximum values for machine ID and sequence
  private static readonly MAX_MACHINE_ID = (1 << ID.MACHINE_ID_BITS) - 1;
  private static readonly MAX_SEQUENCE = (1 << ID.SEQUENCE_BITS) - 1;

  // Last timestamp and sequence number used in the generator
  private static lastTimestamp = -1;
  private static sequence = 0;

  // The machine ID associated with this instance
  private machineId: number;

  /**
   * Creates an instance of OMS_ID with the specified machine ID.
   * @param machineId The machine ID for generating Snowflake IDs.
   * @throws An error if the machine ID is not within the valid range.
   */
  constructor(machineId: number) {
    if (
      !Number.isInteger(machineId) ||
      machineId < 0 ||
      machineId > ID.MAX_MACHINE_ID
    ) {
      throw new Error(
        `Machine ID should be an integer between 0 and ${ID.MAX_MACHINE_ID}`
      );
    }
    this.machineId = machineId;
  }

  /**
   * Waits for the next millisecond if the provided timestamp is in the past.
   * @param lastTimestamp The previous timestamp.
   * @returns The current timestamp.
   */
  private static waitNextMillis(lastTimestamp: number): number {
    let timestamp = Date.now();
    while (timestamp <= lastTimestamp) {
      timestamp = Date.now();
    }
    return timestamp;
  }

  /**
   * Generates a Snowflake ID.
   * @returns A unique Snowflake ID.
   * @throws An error if the clock moves backwards.
   */
  public getSnowflakeID(): string {
    // Calculate the timestamp relative to the defined epoch
    let timestamp = Date.now() - ID.EPOCH;

    if (timestamp < ID.lastTimestamp) {
      throw new Error("Clock moved backwards. Rejecting request.");
    }

    if (timestamp === ID.lastTimestamp) {
      // Increment the sequence number if within the same millisecond
      ID.sequence = (ID.sequence + 1) & ID.MAX_SEQUENCE;
      if (ID.sequence === 0) {
        // Wait for the next millisecond if sequence overflows
        timestamp = ID.waitNextMillis(ID.lastTimestamp);
      }
    } else {
      // Reset sequence number for a new millisecond
      ID.sequence = 0;
    }

    // Update the last timestamp
    ID.lastTimestamp = timestamp;

    // Combine the components to form the Snowflake ID
    const id =
      (BigInt(timestamp) << BigInt(ID.MACHINE_ID_BITS + ID.SEQUENCE_BITS)) |
      (BigInt(this.machineId) << BigInt(ID.SEQUENCE_BITS)) |
      BigInt(ID.sequence);

    return `${id}`;
  }

  /**
   * Generates a unique ID combining the current timestamp and a random string.
   * @returns A unique ID.
   */
  public getUniqueID = (
    length: number = 4,
    timeStamp: boolean = true
  ): string => {
    // Get the current timestamp
    const timestamp = Date.now();

    // Define a function to generate a cryptographically secure random string
    const randomStr = (randomLength: number) => {
      const characters =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let randomString = "";
      for (let i = 0; i < randomLength; i++) {
        randomString += characters.charAt(randomInt(characters.length));
      }
      return randomString;
    };

    const randomLength = Math.max(0, Math.floor(length));

    // Combine timestamp and random string to create a unique ID
    return `${timeStamp ? timestamp.toString(36) : ""}${randomStr(
      randomLength
    )}`;
  };

  /**
   * Generates a serial number based on the provided format and options.
   *
   * @param {SerialNum} data - The input data containing the format and options.
   * @returns {string} The generated serial number.
   */
  public generateSerialNumber = (data: SerialNum): string => {
    const {
      format,
      include_small_case = false,
      separator = "-",
      prefix = "",
    } = data;

    const chars = `${
      include_small_case ? "abcdefghijklmnopqrstuvwxyz" : ""
    }ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789`;

    // Use replace function to efficiently map format 'X' to random chars
    const serialNumber = format
      .replace(/X/g, () => chars.charAt(randomInt(chars.length)))
      .replace(/-/g, separator); // Replace default '-' separator if provided

    return prefix + serialNumber;
  };
}
