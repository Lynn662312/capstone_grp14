"""Privacy-conscious local metrics and OpenTelemetry traces for the demo.

Only a fixed allowlist of metadata is emitted. Never record query text, tokens,
patient/circle IDs, care logs, model prompts, bodies, response data or secrets.
"""
import json, logging, time
from contextlib import contextmanager
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor, SpanExporter, SpanExportResult
from prometheus_client import CollectorRegistry, Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

log = logging.getLogger('carebridge.observability')
if not log.handlers:
    handler=logging.StreamHandler()
    handler.setFormatter(logging.Formatter('%(message)s'))
    log.addHandler(handler)
log.setLevel(logging.INFO)
log.propagate=False
# Uvicorn's default access log includes the URL query string. The structured
# middleware records the matched route template instead.
logging.getLogger('uvicorn.access').disabled=True

class SafeJsonExporter(SpanExporter):
    def export(self, spans):
        for span in spans:
            context=span.get_span_context()
            record={'event':'trace.span','trace_id':format(context.trace_id,'032x'),
              'span_id':format(context.span_id,'016x'), 'parent_span_id':format(span.parent.span_id,'016x') if span.parent else None,
              'name':span.name,'duration_ms':round((span.end_time-span.start_time)/1e6,2),
              'status':str(span.status.status_code.name), 'attributes':dict(span.attributes or {})}
            log.info(json.dumps(record,ensure_ascii=False))
        return SpanExportResult.SUCCESS
    def shutdown(self): pass

provider=TracerProvider()
provider.add_span_processor(SimpleSpanProcessor(SafeJsonExporter()))
tracer=provider.get_tracer('carebridge')
registry=CollectorRegistry()
requests=Counter('carebridge_http_requests_total','HTTP requests by route and status class',['method','route','status_class'],registry=registry)
request_duration=Histogram('carebridge_http_request_duration_seconds','HTTP request duration',['method','route'],registry=registry)
operations=Counter('carebridge_rag_operations_total','RAG operation outcomes',['operation','outcome'],registry=registry)
operation_duration=Histogram('carebridge_rag_operation_duration_seconds','RAG operation duration',['operation'],registry=registry)

@contextmanager
def operation(name):
    started=time.perf_counter()
    with tracer.start_as_current_span(name, record_exception=False, set_status_on_exception=False) as span:
        outcome='success'
        try:
            yield span
        except BaseException:
            outcome='error'
            span.set_status(trace.Status(trace.StatusCode.ERROR))
            raise
        finally:
            if name == 'rag.generate' and span.attributes.get('generation.result') == 'unavailable':
                outcome='error'
                span.set_status(trace.Status(trace.StatusCode.ERROR))
            span.set_attribute('operation.outcome',outcome)
            operations.labels(name,outcome).inc()
            operation_duration.labels(name).observe(time.perf_counter()-started)

def metrics_payload():
    return generate_latest(registry), CONTENT_TYPE_LATEST
