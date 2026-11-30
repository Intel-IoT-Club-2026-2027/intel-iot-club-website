import { expect, test } from "@playwright/test";
import {
  matchMqttTopic,
  validateTopicFilter,
} from "../src/components/MqttBrokerSimulator";

test.describe("MQTT Wildcard Matcher & Filter Validation Unit Tests", () => {
  test("strictly validates MQTT topic filters according to RFC/MQTT v3.1.1", () => {
    // Valid filters
    expect(validateTopicFilter("amrita/coimbatore/+/temperature").valid).toBe(true);
    expect(validateTopicFilter("amrita/coimbatore/#").valid).toBe(true);
    expect(validateTopicFilter("#").valid).toBe(true);
    expect(validateTopicFilter("+").valid).toBe(true);
    expect(validateTopicFilter("+/+/temperature").valid).toBe(true);
    expect(validateTopicFilter("sport/tennis/+").valid).toBe(true);

    // Invalid filters
    expect(validateTopicFilter("").valid).toBe(false);
    expect(validateTopicFilter("sport/tennis#").valid).toBe(false); // '#' not preceded by slash or not alone
    expect(validateTopicFilter("sport/#/ranking").valid).toBe(false); // '#' not at end
    expect(validateTopicFilter("sport/tennis+").valid).toBe(false); // '+' does not occupy entire level
  });

  test("accurately matches topics against MQTT single-level and multi-level wildcards", () => {
    // Exact match
    expect(
      matchMqttTopic(
        "amrita/coimbatore/hall-1/temperature",
        "amrita/coimbatore/hall-1/temperature",
      ),
    ).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/hall-1/temperature",
        "amrita/coimbatore/hall-2/temperature",
      ),
    ).toBe(false);

    // Single-level wildcard (+)
    expect(
      matchMqttTopic(
        "amrita/coimbatore/+/temperature",
        "amrita/coimbatore/hall-1/temperature",
      ),
    ).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/+/temperature",
        "amrita/coimbatore/lab-4/temperature",
      ),
    ).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/+/temperature",
        "amrita/coimbatore/hall-1/humidity",
      ),
    ).toBe(false);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/+/temperature",
        "amrita/coimbatore/hall-1/sub-room/temperature",
      ),
    ).toBe(false); // '+' only matches single level

    // Multi-level wildcard (#)
    expect(matchMqttTopic("amrita/#", "amrita")).toBe(true);
    expect(matchMqttTopic("amrita/#", "amrita/coimbatore")).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/#",
        "amrita/coimbatore/hall-1/temperature",
      ),
    ).toBe(true);
    expect(matchMqttTopic("amrita/coimbatore/lab-4/#", "amrita/coimbatore/lab-4")).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/lab-4/#",
        "amrita/coimbatore/lab-4/power",
      ),
    ).toBe(true);
    expect(
      matchMqttTopic(
        "amrita/coimbatore/lab-4/#",
        "amrita/coimbatore/hall-1/temperature",
      ),
    ).toBe(false);

    // Root wildcard (#)
    expect(matchMqttTopic("#", "any/arbitrary/nested/topic")).toBe(true);
  });
});
