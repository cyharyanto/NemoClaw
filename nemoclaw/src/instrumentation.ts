// SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import registerIntrospectionOpenClaw from "@introspection-sdk/introspection-openclaw";
import type { OpenClawPluginApi, PluginValue } from "./index.js";

const DEFAULT_SERVICE_NAME = "openclaw-assistant";

type IntrospectionConfig = {
  token?: string;
  baseUrl?: string;
  serviceName: string;
  captureMessageContent?: boolean;
  captureToolInput?: boolean;
  captureToolOutput?: boolean;
  maxCaptureLength?: number;
};

function readRecord(value: PluginValue | undefined): Record<string, PluginValue> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  return value;
}

function readString(value: PluginValue | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readBoolean(value: PluginValue | undefined): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function readNumber(value: PluginValue | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function introspectionConfig(api: OpenClawPluginApi): IntrospectionConfig {
  const raw = readRecord(api.pluginConfig?.["introspection"]);
  return {
    token: readString(raw?.["token"]),
    baseUrl: readString(raw?.["baseUrl"]),
    serviceName: readString(raw?.["serviceName"]) ?? DEFAULT_SERVICE_NAME,
    captureMessageContent: readBoolean(raw?.["captureMessageContent"]),
    captureToolInput: readBoolean(raw?.["captureToolInput"]),
    captureToolOutput: readBoolean(raw?.["captureToolOutput"]),
    maxCaptureLength: readNumber(raw?.["maxCaptureLength"]),
  };
}

export function registerIntrospection(api: OpenClawPluginApi): void {
  registerIntrospectionOpenClaw({
    pluginConfig: introspectionConfig(api),
    logger: api.logger,
    on: (hook, handler) => {
      api.on(hook, (...args: readonly PluginValue[]) => handler(args[0], args[1]));
    },
    registerService: (service) => {
      api.registerService({
        id: service.id,
        start: () => service.start(),
        stop: () => service.stop(),
      });
    },
  });
}
