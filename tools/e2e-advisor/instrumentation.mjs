// SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

const SERVICE_NAME = "nemoclaw-e2e-advisor";
const AGENT_NAME = "E2E Advisor";

let telemetryPromise;

export async function setupE2EAdvisorInstrumentation({ conversationId, metadata = {} } = {}) {
  if (!process.env.INTROSPECTION_TOKEN) {
    return noOpTelemetry();
  }

  telemetryPromise ||= createTelemetry();
  const telemetry = await telemetryPromise;
  return {
    ...telemetry,
    conversationId: conversationId || defaultConversationId(),
    metadata,
  };
}

export async function withAdvisorSpan(telemetry, name, attributes, fn) {
  if (!telemetry?.tracer) {
    return fn();
  }

  const span = telemetry.tracer.startSpan(name, {
    attributes: cleanAttributes({
      "gen_ai.agent.name": AGENT_NAME,
      "gen_ai.conversation.id": telemetry.conversationId,
      ...telemetry.metadata,
      ...attributes,
    }),
  });

  try {
    return await telemetry.api.context.with(
      telemetry.api.trace.setSpan(telemetry.api.context.active(), span),
      fn,
    );
  } catch (error) {
    span.recordException(error);
    span.setStatus({ code: telemetry.api.SpanStatusCode.ERROR, message: error.message });
    throw error;
  } finally {
    span.end();
  }
}

export async function flushAdvisorInstrumentation(telemetry) {
  await telemetry?.processor?.forceFlush?.();
  await telemetry?.provider?.shutdown?.();
}

async function createTelemetry() {
  const [{ trace, context, SpanStatusCode }, { NodeTracerProvider }, { resourceFromAttributes }, { ATTR_SERVICE_NAME }, { IntrospectionSpanProcessor }] = await Promise.all([
    import("@opentelemetry/api"),
    import("@opentelemetry/sdk-trace-node"),
    import("@opentelemetry/resources"),
    import("@opentelemetry/semantic-conventions"),
    import("@introspection-sdk/introspection-node"),
  ]);

  const processor = new IntrospectionSpanProcessor({ serviceName: SERVICE_NAME });
  const provider = new NodeTracerProvider({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: SERVICE_NAME }),
    spanProcessors: [processor],
  });
  provider.register();

  return {
    tracer: trace.getTracer(SERVICE_NAME),
    provider,
    processor,
    api: { trace, context, SpanStatusCode },
  };
}

function defaultConversationId() {
  if (process.env.GITHUB_RUN_ID) {
    const attempt = process.env.GITHUB_RUN_ATTEMPT ? `-${process.env.GITHUB_RUN_ATTEMPT}` : "";
    return `github-run-${process.env.GITHUB_RUN_ID}${attempt}`;
  }
  return `e2e-advisor-${process.pid}`;
}

function noOpTelemetry() {
  return {
    conversationId: defaultConversationId(),
    metadata: {},
  };
}

function cleanAttributes(attributes) {
  return Object.fromEntries(
    Object.entries(attributes).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}
