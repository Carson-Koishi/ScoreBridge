"""Block Python socket connections during staged offline research inference."""
import runpy, sys
import onnxruntime as ort
ort.disable_telemetry_events()
def audit(event,args):
    if event in ('socket.connect','socket.getaddrinfo'):
        raise RuntimeError('Phase8A offline inference: network access prohibited')
sys.addaudithook(audit)
module=sys.argv.pop(1)
if module == 'oemer.ete':
    # Constrain native thread pools for this shared-machine CPU benchmark.
    original_session = ort.InferenceSession
    def bounded_session(*args, **kwargs):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        kwargs['sess_options'] = options
        return original_session(*args, **kwargs)
    ort.InferenceSession = bounded_session
sys.argv[0]=module
runpy.run_module(module,run_name='__main__')
