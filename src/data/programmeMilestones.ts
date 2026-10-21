/**
 * src/data/programmeMilestones.ts
 *
 * Authoritative schema, data, and pure calculation utilities for the
 * Trainee Milestone Completion Tracker & Capstone Submission Dashboard.
 * Reference: Issue #100
 */

export interface ProgrammeMilestone {
  id: string;
  title: string;
  requirement: string;
}

export interface ProgrammeStage {
  id: string; // e.g. "stage-01"
  number: number;
  title: string;
  curriculumDomain: string;
  milestones: ProgrammeMilestone[];
}

export interface CapstoneVerificationChecklist {
  schematics: boolean;
  firmware: boolean;
  powerBOM: boolean;
}

export interface CapstoneSubmissionRecord {
  traineeName: string;
  rollNumber: string;
  projectTitle: string;
  wing: string;
  githubUrl: string;
  checklist: CapstoneVerificationChecklist;
  submittedAt: string;
}

export interface TraineeProgressState {
  version: number;
  completedMilestones: Record<string, boolean>;
  lastUpdated: string;
}

export const TRAINEE_PROGRESS_STORAGE_KEY = "intel_iot_trainee_progress";
export const CAPSTONE_SUBMISSION_STORAGE_KEY = "intel_iot_capstone_submission";

export const GITHUB_REPO_REGEX =
  /^https:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/;

export const CLUB_WINGS = [
  "AI & Software",
  "Physical AI",
  "PR",
] as const;

export type ClubWing = (typeof CLUB_WINGS)[number];

export const CAPSTONE_CHECKLIST_LABELS: Record<
  keyof CapstoneVerificationChecklist,
  string
> = {
  schematics: "Reproducible hardware schematics in /hardware",
  firmware: "FreeRTOS / Bare-metal firmware builds cleanly in CI",
  powerBOM: "Measured power budget and BOM included in README.md",
};

export const PROGRAMME_STAGES: ProgrammeStage[] = [
  {
    id: "stage-01",
    number: 1,
    title: "Stage 01: Core Systems & Firmware",
    curriculumDomain: "Hardware & Software Foundations",
    milestones: [
      {
        id: "bare-metal-c",
        title: "Bare-Metal C",
        requirement:
          "Direct register manipulation, bare-metal startup assembly, linker script memory allocation, and peripheral memory mapping without standard library overhead.",
      },
      {
        id: "freertos-tasks",
        title: "FreeRTOS Tasks",
        requirement:
          "Deterministic preemptive multitasking, priority scheduling, task notifications, queues, and mutex synchronization.",
      },
      {
        id: "gpio-timer-interrupts",
        title: "GPIO & Timer Interrupts",
        requirement:
          "Non-blocking hardware pin change interrupts with software debounce and periodic hardware timer tick callbacks.",
      },
      {
        id: "logic-analyzer-trace",
        title: "Logic Analyzer trace",
        requirement:
          "Protocol waveform decoding (I2C/SPI/UART) and timing jitter verification using an 8-channel logic analyzer.",
      },
    ],
  },
  {
    id: "stage-02",
    number: 2,
    title: "Stage 02: Edge AI & TinyML",
    curriculumDomain: "Connected Embedded Systems & Edge AI",
    milestones: [
      {
        id: "sensor-dsp-filtering",
        title: "Sensor DSP Filtering",
        requirement:
          "Real-time digital signal processing pipeline with IIR low-pass and Kalman filtering for inertial/environmental sensors.",
      },
      {
        id: "tinyml-quantization",
        title: "TinyML Quantization",
        requirement:
          "Post-training INT8 weight quantization, activation scaling, and memory footprint minimization for ARM Cortex-M / ESP32 targets.",
      },
      {
        id: "edge-impulse-pipeline",
        title: "Edge Impulse Pipeline",
        requirement:
          "Dataset curation, windowing, spectral feature extraction, training, and standalone C++ deployment library generation.",
      },
      {
        id: "on-device-inference",
        title: "On-Device Inference",
        requirement:
          "Edge model deployment executing on microcontroller hardware within constrained inference time and SRAM budgets.",
      },
    ],
  },
  {
    id: "stage-03",
    number: 3,
    title: "Stage 03: Distributed IoT & Cloud Protocols",
    curriculumDomain: "Distributed IoT & Edge Systems",
    milestones: [
      {
        id: "mqtt-tls-broker",
        title: "MQTT TLS Broker Setup",
        requirement:
          "Secure mutual TLS v1.3 encrypted broker communication with client X.509 certificate validation and QoS levels.",
      },
      {
        id: "coap-rest-endpoints",
        title: "CoAP REST endpoints",
        requirement:
          "Constrained Application Protocol (CoAP) asynchronous UDP endpoints with resource observe and RESTful verbs.",
      },
      {
        id: "protobuf-cbor-serialization",
        title: "Protobuf / CBOR serialization",
        requirement:
          "Compact binary schema serialization using Protocol Buffers and Concise Binary Object Representation (CBOR).",
      },
      {
        id: "ota-firmware-updates",
        title: "OTA Firmware updates",
        requirement:
          "Dual-bank secure Over-The-Air firmware updates with SHA-256 signature verification and automatic failover rollback.",
      },
    ],
  },
  {
    id: "stage-04",
    number: 4,
    title: "Stage 04: Capstone Engineering Project",
    curriculumDomain: "Production Engineering & Capstone",
    milestones: [
      {
        id: "4-layer-pcb",
        title: "4-Layer Hardware PCB",
        requirement:
          "Production 4-layer PCB design in KiCAD with controlled 50Ω trace impedance, dedicated ground planes, and DRC compliance.",
      },
      {
        id: "custom-3d-enclosure",
        title: "Custom 3D Enclosure",
        requirement:
          "Parametric CAD enclosure design with port tolerances, snap-fit joints, thermal ventilation, and 3D printing.",
      },
      {
        id: "edge-to-cloud-integration",
        title: "Edge-to-Cloud Integration",
        requirement:
          "Full bidirectional pipeline from sensor acquisition node to cloud database, telemetry stream, and live dashboard.",
      },
      {
        id: "capstone-demo-teardown",
        title: "Capstone Demo Teardown",
        requirement:
          "Live operational bench demo, hardware teardown presentation, failure mode analysis, and peer engineering review.",
      },
    ],
  },
];

export const ALL_MILESTONES = PROGRAMME_STAGES.flatMap(
  (stage) => stage.milestones
);

export const TOTAL_PROGRAMME_MILESTONES = ALL_MILESTONES.length;

export const VALID_MILESTONE_IDS = new Set(
  ALL_MILESTONES.map((milestone) => milestone.id)
);

export type StageBadgeStatus = "Pending" | "In Progress" | "Stage Verified";

export interface StageProgressCalculation {
  stageId: string;
  stageNumber: number;
  stageTitle: string;
  totalMilestones: number;
  completedMilestones: number;
  percentage: number;
  status: StageBadgeStatus;
}

export interface OverallProgressCalculation {
  totalMilestones: number;
  completedMilestones: number;
  percentage: number;
  stages: StageProgressCalculation[];
  isStage4Unlocked: boolean;
}

/**
 * Calculates progress statistics safely handling zero denominators,
 * missing data, and invalid keys.
 */
export function calculateProgress(
  completedMap: Record<string, boolean>
): OverallProgressCalculation {
  const stageCalculations: StageProgressCalculation[] = PROGRAMME_STAGES.map(
    (stage) => {
      const total = stage.milestones.length;
      const completed = stage.milestones.filter(
        (m) => Boolean(completedMap[m.id])
      ).length;
      const percentage =
        total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

      let status: StageBadgeStatus = "Pending";
      if (percentage === 100) {
        status = "Stage Verified";
      } else if (percentage > 0) {
        status = "In Progress";
      }

      return {
        stageId: stage.id,
        stageNumber: stage.number,
        stageTitle: stage.title,
        totalMilestones: total,
        completedMilestones: completed,
        percentage,
        status,
      };
    }
  );

  const completedCount = ALL_MILESTONES.filter(
    (m) => Boolean(completedMap[m.id])
  ).length;

  const overallPercentage =
    TOTAL_PROGRAMME_MILESTONES > 0
      ? Math.min(
          100,
          Math.round((completedCount / TOTAL_PROGRAMME_MILESTONES) * 100)
        )
      : 0;

  // Stage 4 is reached when Stages 1-3 have substantial progression or when user interacts
  const isStage4Unlocked =
    stageCalculations.slice(0, 3).every((s) => s.completedMilestones > 0) ||
    (stageCalculations[3]?.completedMilestones ?? 0) > 0;

  return {
    totalMilestones: TOTAL_PROGRAMME_MILESTONES,
    completedMilestones: completedCount,
    percentage: overallPercentage,
    stages: stageCalculations,
    isStage4Unlocked,
  };
}

/**
 * Validates a GitHub repository URL strictly against the regex in Issue #100:
 * ^https:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$
 */
export function validateGitHubUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  return GITHUB_REPO_REGEX.test(trimmed);
}

/**
 * Parses progress state from raw JSON string with validation.
 */
export function parseStoredProgress(
  raw: string | null
): Record<string, boolean> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      // Support both { completedMilestones: { ... } } and direct dictionary
      const source =
        "completedMilestones" in parsed &&
        typeof (parsed as { completedMilestones: unknown }).completedMilestones ===
          "object" &&
        (parsed as { completedMilestones: unknown }).completedMilestones !== null
          ? ((parsed as { completedMilestones: Record<string, unknown> })
              .completedMilestones as Record<string, unknown>)
          : (parsed as Record<string, unknown>);

      const validated: Record<string, boolean> = {};
      for (const [key, val] of Object.entries(source)) {
        if (VALID_MILESTONE_IDS.has(key) && typeof val === "boolean") {
          validated[key] = val;
        }
      }
      return validated;
    }
  } catch {
    // Malformed JSON fallback
  }
  return {};
}

/**
 * Parses capstone submission record safely from raw JSON string.
 */
export function parseStoredSubmission(
  raw: string | null
): CapstoneSubmissionRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      const obj = parsed as Record<string, unknown>;
      if (
        typeof obj.traineeName === "string" &&
        typeof obj.rollNumber === "string" &&
        typeof obj.projectTitle === "string" &&
        typeof obj.wing === "string" &&
        typeof obj.githubUrl === "string" &&
        typeof obj.submittedAt === "string" &&
        typeof obj.checklist === "object" &&
        obj.checklist !== null
      ) {
        const check = obj.checklist as Record<string, unknown>;
        return {
          traineeName: obj.traineeName.trim(),
          rollNumber: obj.rollNumber.trim(),
          projectTitle: obj.projectTitle.trim(),
          wing: obj.wing.trim(),
          githubUrl: obj.githubUrl.trim(),
          checklist: {
            schematics: Boolean(check.schematics),
            firmware: Boolean(check.firmware),
            powerBOM: Boolean(check.powerBOM),
          },
          submittedAt: obj.submittedAt,
        };
      }
    }
  } catch {
    // Malformed JSON fallback
  }
  return null;
}

/**
 * Generates a clean, readable Markdown record for export.
 */
export function generateMarkdownRecord(options: {
  completedMap: Record<string, boolean>;
  submission: CapstoneSubmissionRecord | null;
}): string {
  const { completedMap, submission } = options;
  const progress = calculateProgress(completedMap);
  const now = new Date().toISOString();

  const lines: string[] = [
    "# Intel IoT Club — Trainee Milestone Progress Record",
    "",
    `> **Generated:** ${now}`,
    `> **Overall Progress:** ${progress.percentage}% completed (${progress.completedMilestones} of ${progress.totalMilestones} Milestones)`,
  ];

  if (submission) {
    lines.push(`> **Trainee:** ${submission.traineeName} (${submission.rollNumber})`);
    lines.push(`> **Wing:** ${submission.wing}`);
  }

  lines.push("", "---", "", "## 1. Stage Readiness Breakdown", "");

  for (const stage of progress.stages) {
    lines.push(
      `- **${stage.stageTitle}:** ${stage.status} — ${stage.percentage}% (${stage.completedMilestones}/${stage.totalMilestones} milestones)`
    );
  }

  lines.push("", "---", "", "## 2. Milestone Checklist", "");

  for (const stage of PROGRAMME_STAGES) {
    lines.push(`### ${stage.title}`);
    for (const milestone of stage.milestones) {
      const isDone = Boolean(completedMap[milestone.id]);
      lines.push(
        `- [${isDone ? "x" : " "}] **${milestone.title}**: ${milestone.requirement}`
      );
    }
    lines.push("");
  }

  if (submission) {
    lines.push("---", "", "## 3. Capstone Project Submission Record", "");
    lines.push(`- **Project Title:** ${submission.projectTitle}`);
    lines.push(`- **Selected Wing:** ${submission.wing}`);
    lines.push(`- **GitHub Repository:** [${submission.githubUrl}](${submission.githubUrl})`);
    lines.push(`- **Submission Timestamp:** ${submission.submittedAt}`);
    lines.push("- **Verification Checklist:**");
    lines.push(
      `  - [${submission.checklist.schematics ? "x" : " "}] ${CAPSTONE_CHECKLIST_LABELS.schematics}`
    );
    lines.push(
      `  - [${submission.checklist.firmware ? "x" : " "}] ${CAPSTONE_CHECKLIST_LABELS.firmware}`
    );
    lines.push(
      `  - [${submission.checklist.powerBOM ? "x" : " "}] ${CAPSTONE_CHECKLIST_LABELS.powerBOM}`
    );
    lines.push("");
  }

  lines.push("---", "", "_Intel IoT Club · Trainee Progression System_");
  return lines.join("\n");
}
