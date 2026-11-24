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

test.describe("MQTT Pub/Sub Broker Hierarchy Simulator UI on /lab", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab");
  });

  test("renders the MQTT simulator and initial topic tree", async ({ page }) => {
    const section = page.locator("#mqtt-broker-simulator");
    await expect(section).toBeVisible();

    // Verify heading
    await expect(
      section.getByRole("heading", { name: /MQTT pub\/sub broker hierarchy & wildcard matcher/i }),
    ).toBeVisible();

    // Verify Virtual Publisher panel is present
    await expect(section.getByText("Virtual Publisher Node")).toBeVisible();

    // Verify Topic Hierarchy Tree panel is present
    await expect(section.getByText("Topic Hierarchy Tree")).toBeVisible();

    // Verify Active Client Nodes list has default subscribers
    await expect(section.getByText("Campus Ops Dashboard", { exact: true })).toBeVisible();
    await expect(section.getByText("InfluxDB Historian", { exact: true })).toBeVisible();
  });

  test("publishes a telemetry payload and dispatches to matching subscribers", async ({ page }) => {
    const section = page.locator("#mqtt-broker-simulator");

    // Click "Publish to Broker"
    const publishBtn = section.getByRole("button", { name: "Publish to Broker" });
    await publishBtn.click();

    // Check that event log records the publication
    const terminal = section.getByRole("region", { name: "Terminal log output" });
    await expect(terminal.getByText("Client published payload")).toBeVisible();
    await expect(terminal.getByText("Broker routed message")).toBeVisible();
  });

  test("switches QoS mode in Handshake visualizer and inspects packet headers", async ({ page }) => {
    const section = page.locator("#mqtt-broker-simulator");
    const handshakeSection = section.getByRole("region", { name: "QoS Protocol Handshake Visualizer" });

    // Click QoS 2 diagram mode
    const qos2Btn = handshakeSection.getByRole("button", { name: "QoS 2" });
    await qos2Btn.click();

    // Verify sequence diagram shows PUBREC / PUBREL / PUBCOMP
    await expect(handshakeSection.locator("svg").getByText(/PUBREC/).first()).toBeVisible();
    await expect(handshakeSection.locator("svg").getByText(/PUBREL/).first()).toBeVisible();

    // Click on a packet line to inspect headers
    const pubrec = handshakeSection.locator("svg").getByText(/PUBREC/).first();
    await pubrec.click();

    // Inspector should show PUBREC packet type
    await expect(handshakeSection.getByText("Packet Header Inspector")).toBeVisible();
  });
});
