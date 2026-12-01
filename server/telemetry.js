export async function startTelemetry(env) {
  const connectionString = env.APPLICATIONINSIGHTS_CONNECTION_STRING?.trim();
  if (!connectionString) return undefined;

  try {
    const [
      { ManagedIdentityCredential },
      { AzureMonitorTraceExporter },
      { SpanKind, SpanStatusCode },
      { BatchSpanProcessor, NodeTracerProvider },
    ] = await Promise.all([
      import('@azure/identity'),
      import('@azure/monitor-opentelemetry-exporter'),
      import('@opentelemetry/api'),
      import('@opentelemetry/sdk-trace-node'),
    ]);

    const credential = env.APPLICATIONINSIGHTS_CLIENT_ID?.trim()
      ? new ManagedIdentityCredential({ clientId: env.APPLICATIONINSIGHTS_CLIENT_ID.trim() })
      : new ManagedIdentityCredential();
    const exporter = new AzureMonitorTraceExporter({ connectionString, credential, disableOfflineStorage: true });
    const provider = new NodeTracerProvider({ spanProcessors: [new BatchSpanProcessor(exporter)] });
    const tracer = provider.getTracer('astro-portfolio');

    return {
      track(route, response) {
        const span = tracer.startSpan(`GET ${route}`, {
          kind: SpanKind.SERVER,
          attributes: { 'http.request.method': 'GET', 'http.route': route },
        });
        response.once('close', () => {
          if (response.writableFinished) span.setAttribute('http.response.status_code', response.statusCode);
          if (!response.writableFinished || response.statusCode >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
          span.end();
        });
      },
      shutdown: () => provider.shutdown(),
    };
  } catch (error) {
    console.error('Application Insights could not start; check its runtime configuration.', error?.name);
    return undefined;
  }
}
