import { formatHexBytes, MAX_BYTES_PER_PHASE, type BusConfiguration } from "./model";

export type FirmwareTarget = "esp-idf" | "stm32-hal";
export interface FirmwareExample {
  targetLabel: string;
  code: string;
  assumptions: readonly string[];
  references: readonly { title: string; url: string }[];
}

const IDF_DOCS = "https://docs.espressif.com/projects/esp-idf/en/v5.3.2/esp32/api-reference/peripherals/";
const HAL_DOCS = "https://github.com/STMicroelectronics/stm32f4xx_hal_driver/tree/v1.8.2";

function espIdf(configuration: BusConfiguration): FirmwareExample {
  const i2c = configuration.protocol === "i2c";
  const header = `/* Classic ESP32, ESP-IDF v5.3.2. Illustrative initialization only.
 * Review GPIO wiring, voltage levels, clock routing and device datasheet first.
 * Call once from app_main; do not initialize an already-owned peripheral.
 * Diagnostic faults and simulated receive bytes are not hardware configuration.
 */\n`;
  const code = i2c ? `${header}#include <stdbool.h>
#include "driver/gpio.h"
#include "driver/i2c_master.h"
#include "esp_err.h"

static i2c_master_bus_handle_t lab_bus;
static i2c_master_dev_handle_t lab_device;

void lab_bus_init(void)
{
    const i2c_master_bus_config_t bus = {
        .i2c_port = I2C_NUM_0,
        .sda_io_num = GPIO_NUM_21, // Example wiring, not a board guarantee
        .scl_io_num = GPIO_NUM_22,
        .clk_source = I2C_CLK_SRC_DEFAULT,
        .glitch_ignore_cnt = 7, // SDK example filter; verify for this bus
        .flags.enable_internal_pullup = false, // External pull-ups required
    };
    ESP_ERROR_CHECK(i2c_new_master_bus(&bus, &lab_bus));
    const i2c_device_config_t device = {
        .dev_addr_length = I2C_ADDR_BIT_LEN_7,
        .device_address = 0x${formatHexBytes([configuration.address])}, // Unshifted seven-bit address
        .scl_speed_hz = ${configuration.frequencyHz},
    };
    ESP_ERROR_CHECK(i2c_master_bus_add_device(lab_bus, &device, &lab_device));
}
` : `${header}#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "esp_err.h"

static spi_device_handle_t lab_device;

void lab_bus_init(void)
{
    const spi_bus_config_t bus = {
        .mosi_io_num = GPIO_NUM_23,
        .miso_io_num = GPIO_NUM_19,
        .sclk_io_num = GPIO_NUM_18,
        .quadwp_io_num = -1,
        .quadhd_io_num = -1,
        .max_transfer_sz = ${MAX_BYTES_PER_PHASE},
    };
    ESP_ERROR_CHECK(spi_bus_initialize(SPI2_HOST, &bus, SPI_DMA_DISABLED));
    const spi_device_interface_config_t device = {
        .clock_source = SPI_CLK_SRC_DEFAULT,
        .clock_speed_hz = ${configuration.frequencyHz}, // Requested; driver may quantize
        .mode = ${configuration.mode}, // CPOL=${configuration.mode >> 1}, CPHA=${configuration.mode & 1}
        .spics_io_num = GPIO_NUM_27, // Example active-low CS
        .queue_size = 1,
        .flags = 0, // Full duplex, MSB first
        .input_delay_ns = 0, // Example only: characterize the actual target delay
    };
    ESP_ERROR_CHECK(spi_bus_add_device(SPI2_HOST, &device, &lab_device));
}
`;
  return {
    targetLabel: "Classic ESP32 / ESP-IDF v5.3.2", code,
    assumptions: [
      "Targets the original ESP32, not ESP32-S3/C3. These GPIO choices are examples; verify your board schematic and pin conflicts.",
      i2c ? "I2C0 uses SDA GPIO21 and SCL GPIO22. Fit suitable external pull-ups to the correct rail. This uses the new i2c_master driver; do not mix it with the legacy i2c driver."
        : "SPI2 uses MOSI GPIO23, MISO GPIO19, SCK GPIO18 and active-low CS GPIO27, routed through the GPIO matrix. DMA is disabled; the input delay value must be characterized for the device.",
      i2c ? "The driver chooses I2C_CLK_SRC_DEFAULT; the glitch filter uses the SDK's example value 7. Check rise times, filter requirements and actual SCL frequency."
        : "SPI_CLK_SRC_DEFAULT selects the SDK's default source. clock_speed_hz is a requested rate; source clocks/dividers may produce a different actual SCK. Measure it before checking the target's timing limits.",
      i2c ? "Declare esp_driver_i2c and esp_driver_gpio in the component's CMake REQUIRES/PRIV_REQUIRES list."
        : "Declare esp_driver_spi and esp_driver_gpio in the component's CMake REQUIRES/PRIV_REQUIRES list.",
      "Initialization only: integrate error handling and resource cleanup into your project. The example has not been compiled against a local SDK or tested on hardware.",
    ],
    references: [{ title: "ESP-IDF v5.3.2 driver documentation", url: `${IDF_DOCS}${i2c ? "i2c" : "spi_master"}.html` }],
  };
}

function stm32(configuration: BusConfiguration): FirmwareExample {
  const i2c = configuration.protocol === "i2c";
  const header = `/* STM32F407VG, STM32F4 HAL driver v1.8.2.
 * Adapt a project with STM32F407xx, HAL_Init and SystemClock_Config completed.
 * Merge these MSP callbacks with CubeMX-generated code; do not duplicate them.
 * Call lab_bus_init once, check its return value, and retain the handle.
 * Initialization only; diagnostic faults are not applied to this code.
 */
#include "stm32f4xx_hal.h"
\n`;
  const code = i2c ? `${header}I2C_HandleTypeDef lab_i2c = {0};
#define LAB_TARGET_ADDRESS_7BIT 0x${formatHexBytes([configuration.address])}U
// For HAL I2C transaction DevAddress: use (LAB_TARGET_ADDRESS_7BIT << 1).
// The remote target address is NOT the controller's OwnAddress1.

void HAL_I2C_MspInit(I2C_HandleTypeDef *handle)
{
    if (handle->Instance != I2C1) return;
    __HAL_RCC_GPIOB_CLK_ENABLE();
    __HAL_RCC_I2C1_CLK_ENABLE();
    GPIO_InitTypeDef gpio = {0};
    gpio.Pin = GPIO_PIN_8 | GPIO_PIN_9; // PB8 SCL, PB9 SDA; verify board routing
    gpio.Mode = GPIO_MODE_AF_OD;
    gpio.Pull = GPIO_NOPULL; // Appropriate external pull-ups required
    gpio.Speed = GPIO_SPEED_FREQ_VERY_HIGH;
    gpio.Alternate = GPIO_AF4_I2C1;
    HAL_GPIO_Init(GPIOB, &gpio);
}

HAL_StatusTypeDef lab_bus_init(void)
{
    lab_i2c.Instance = I2C1;
    lab_i2c.Init.ClockSpeed = ${configuration.frequencyHz}U;
    lab_i2c.Init.DutyCycle = I2C_DUTYCYCLE_2;
    lab_i2c.Init.OwnAddress1 = 0;
    lab_i2c.Init.AddressingMode = I2C_ADDRESSINGMODE_7BIT;
    lab_i2c.Init.DualAddressMode = I2C_DUALADDRESS_DISABLE;
    lab_i2c.Init.OwnAddress2 = 0;
    lab_i2c.Init.GeneralCallMode = I2C_GENERALCALL_DISABLE;
    lab_i2c.Init.NoStretchMode = I2C_NOSTRETCH_DISABLE;
    // F4 HAL computes timing from the configured APB1 clock; no universal TIMINGR.
    return HAL_I2C_Init(&lab_i2c);
}
` : `${header}SPI_HandleTypeDef lab_spi = {0};
uint32_t lab_spi_actual_hz = 0; // Inspect after successful initialization
#define LAB_SPI_REQUEST_HZ ${configuration.frequencyHz}U

void HAL_SPI_MspInit(SPI_HandleTypeDef *handle)
{
    if (handle->Instance != SPI1) return;
    __HAL_RCC_GPIOA_CLK_ENABLE();
    __HAL_RCC_SPI1_CLK_ENABLE();
    GPIO_InitTypeDef gpio = {0};
    gpio.Pin = GPIO_PIN_5 | GPIO_PIN_6 | GPIO_PIN_7; // PA5 SCK, PA6 MISO, PA7 MOSI
    gpio.Mode = GPIO_MODE_AF_PP;
    gpio.Pull = GPIO_NOPULL;
    gpio.Speed = GPIO_SPEED_FREQ_VERY_HIGH;
    gpio.Alternate = GPIO_AF5_SPI1;
    HAL_GPIO_Init(GPIOA, &gpio);
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_4, GPIO_PIN_SET); // CS inactive before output enable
    gpio.Pin = GPIO_PIN_4;
    gpio.Mode = GPIO_MODE_OUTPUT_PP;
    gpio.Alternate = 0;
    HAL_GPIO_Init(GPIOA, &gpio);
}

HAL_StatusTypeDef lab_bus_init(void)
{
    static const struct { uint32_t divisor; uint32_t setting; } choices[] = {
        {2U, SPI_BAUDRATEPRESCALER_2}, {4U, SPI_BAUDRATEPRESCALER_4},
        {8U, SPI_BAUDRATEPRESCALER_8}, {16U, SPI_BAUDRATEPRESCALER_16},
        {32U, SPI_BAUDRATEPRESCALER_32}, {64U, SPI_BAUDRATEPRESCALER_64},
        {128U, SPI_BAUDRATEPRESCALER_128}, {256U, SPI_BAUDRATEPRESCALER_256},
    };
    const uint32_t pclk = HAL_RCC_GetPCLK2Freq(); // SPI1 is on APB2 on STM32F407
    if (pclk == 0U) return HAL_ERROR;
    uint32_t index;
    for (index = 0; index < sizeof(choices) / sizeof(choices[0]); ++index) {
        if ((uint64_t)pclk <= (uint64_t)LAB_SPI_REQUEST_HZ * choices[index].divisor) break;
    }
    if (index == sizeof(choices) / sizeof(choices[0])) return HAL_ERROR;
    lab_spi.Instance = SPI1;
    lab_spi.Init.Mode = SPI_MODE_MASTER;
    lab_spi.Init.Direction = SPI_DIRECTION_2LINES;
    lab_spi.Init.DataSize = SPI_DATASIZE_8BIT;
    lab_spi.Init.CLKPolarity = ${configuration.mode >= 2 ? "SPI_POLARITY_HIGH" : "SPI_POLARITY_LOW"};
    lab_spi.Init.CLKPhase = ${(configuration.mode & 1) === 1 ? "SPI_PHASE_2EDGE" : "SPI_PHASE_1EDGE"};
    lab_spi.Init.NSS = SPI_NSS_SOFT;
    lab_spi.Init.BaudRatePrescaler = choices[index].setting;
    lab_spi.Init.FirstBit = SPI_FIRSTBIT_MSB;
    lab_spi.Init.TIMode = SPI_TIMODE_DISABLE;
    lab_spi.Init.CRCCalculation = SPI_CRCCALCULATION_DISABLE;
    // CRCPolynomial is unused when CRC is disabled in this HAL version.
    const HAL_StatusTypeDef status = HAL_SPI_Init(&lab_spi);
    if (status == HAL_OK) lab_spi_actual_hz = pclk / choices[index].divisor;
    return status;
}
// For a later transaction, drive PA4 low before HAL_SPI_TransmitReceive,
// wait for completion, then drive PA4 high. Do not toggle CS during a frame.
`;
  return {
    targetLabel: "STM32F407VG / STM32F4 HAL v1.8.2", code,
    assumptions: [
      "Targets STM32F407VG with the STM32F4 HAL v1.8.2 driver API and STM32F407xx device definition. Other STM32 families can have different peripherals and timing fields.",
      i2c ? "I2C1 uses PB8/PB9 with AF4 open-drain GPIO and external pull-ups. Verify those pins are exposed and available on your board. HAL derives I2C timing from APB1; verify your clock tree and actual SCL rate."
        : "SPI1 uses PA5/PA6/PA7 with AF5 and software active-low CS on PA4. The example queries APB2 at runtime and selects /2…/256 without exceeding the requested frequency; an exact match is not guaranteed. Unattainable rates return HAL_ERROR.",
      "Initialize HAL and configure your board's oscillator/PLL/APB clocks first. Merge the MSP callback into your CubeMX project and enable the corresponding HAL module; do not duplicate generated handles or callbacks.",
      "Initialization only: adapt transfer/error handling and verify GPIO speed, voltage and timing limits. The example has not been compiled against a local SDK or tested on hardware.",
    ],
    references: [{ title: "STM32F4 HAL driver v1.8.2", url: HAL_DOCS }],
  };
}

export function generateFirmwareExample(configuration: BusConfiguration, target: FirmwareTarget): FirmwareExample {
  return target === "esp-idf" ? espIdf(configuration) : stm32(configuration);
}
