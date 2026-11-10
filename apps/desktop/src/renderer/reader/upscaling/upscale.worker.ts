import { fragmentGL, presentWGSL, vertexGL } from './shaders';
import type { UpscaleOptions, UpscaleReply, UpscaleRequest } from './upscaler';
import { renderWithFallback } from './upscaler';
import type * as Anime4K from 'anime4k-webgpu';

let device: GPUDevice | undefined,
  gpuFailed = false;
let gpuReason: string | undefined;
let gpuLibrary: typeof Anime4K | undefined;
let glCanvas: OffscreenCanvas | undefined,
  gl: WebGLRenderingContext | null | undefined,
  program: WebGLProgram | undefined;
function releaseGraph(value: unknown, seen = new Set<unknown>()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (
    (typeof GPUTexture !== 'undefined' && value instanceof GPUTexture) ||
    (typeof GPUBuffer !== 'undefined' && value instanceof GPUBuffer)
  ) {
    value.destroy();
    return;
  }
  for (const child of Object.values(value)) releaseGraph(child, seen);
}
async function renderGPU(image: ImageBitmap, options: UpscaleOptions): Promise<ImageBitmap> {
  if (gpuFailed || !navigator.gpu) throw new Error('WebGPU unavailable');
  if (!device) {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
    if (!adapter) throw new Error('No WebGPU adapter');
    device = await adapter.requestDevice();
    void device.lost.then(() => {
      gpuFailed = true;
      device = undefined;
    });
  }
  if (!gpuLibrary) {
    const loaded = await import('anime4k-webgpu');
    // The pinned upstream bundle is UMD; its declarations describe named exports.
    gpuLibrary =
      'CNNx2M' in loaded ? loaded : (loaded as unknown as { default: typeof Anime4K }).default;
    if (typeof gpuLibrary?.CNNx2M !== 'function' || typeof gpuLibrary.DoG !== 'function')
      throw new Error('Anime4K exports unavailable');
  }
  const gpu = device;
  gpu.pushErrorScope('validation');
  const input = gpu.createTexture({
    size: [image.width, image.height],
    format: 'rgba8unorm',
    usage:
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.RENDER_ATTACHMENT,
  });
  const stages: unknown[] = [];
  const canvas = new OffscreenCanvas(options.width, options.height);
  const context = canvas.getContext('webgpu');
  if (!context) {
    input.destroy();
    await gpu.popErrorScope();
    throw new Error('No WebGPU canvas');
  }
  try {
    gpu.queue.copyExternalImageToTexture({ source: image }, { texture: input }, [
      image.width,
      image.height,
    ]);
    let output = input;
    if (options.mode === 'quality') {
      const cnn = new gpuLibrary.CNNx2M({ device: gpu, inputTexture: output });
      stages.push(cnn);
      output = cnn.getOutputTexture();
    }
    const deblur = new gpuLibrary.DoG({ device: gpu, inputTexture: output });
    stages.push(deblur);
    deblur.updateParam('strength', options.sharpness * 2);
    output = deblur.getOutputTexture();
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device: gpu, format, alphaMode: 'opaque' });
    const module = gpu.createShaderModule({ code: presentWGSL });
    const compilation = await module.getCompilationInfo();
    const errors = compilation.messages.filter((message) => message.type === 'error');
    if (errors.length)
      throw new Error(
        errors
          .map(
            (message) =>
              `Presentation shader ${message.lineNum}:${message.linePos}: ${message.message}`,
          )
          .join('; '),
      );
    const pipeline = await gpu.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vs' },
      fragment: { module, entryPoint: 'fs', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
    const bind = gpu.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: output.createView() },
        { binding: 1, resource: gpu.createSampler({ magFilter: 'linear', minFilter: 'linear' }) },
      ],
    });
    const encoder = gpu.createCommandEncoder();
    for (const stage of stages as Array<{ pass(encoder: GPUCommandEncoder): void }>)
      stage.pass(encoder);
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          clearValue: [0, 0, 0, 1],
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bind);
    pass.draw(3);
    pass.end();
    gpu.queue.submit([encoder.finish()]);
    await gpu.queue.onSubmittedWorkDone();
    const issue = await gpu.popErrorScope();
    if (issue) throw new Error(issue.message);
    return canvas.transferToImageBitmap();
  } finally {
    releaseGraph(stages);
    input.destroy();
    context.unconfigure();
  }
}
function renderGL(image: ImageBitmap, options: UpscaleOptions): ImageBitmap {
  if (gl === undefined) {
    glCanvas = new OffscreenCanvas(options.width, options.height);
    gl = glCanvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
  }
  if (!gl || !glCanvas || gl.isContextLost()) throw new Error('WebGL unavailable');
  const context = gl;
  glCanvas.width = options.width;
  glCanvas.height = options.height;
  if (!program) {
    const shader = (type: number, source: string) => {
      const shader = context.createShader(type);
      if (!shader) throw new Error('Shader allocation failed');
      context.shaderSource(shader, source);
      context.compileShader(shader);
      if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
        const error = context.getShaderInfoLog(shader);
        context.deleteShader(shader);
        throw new Error(error ?? 'Shader compile failed');
      }
      return shader;
    };
    const vertex = shader(context.VERTEX_SHADER, vertexGL),
      fragment = shader(context.FRAGMENT_SHADER, fragmentGL);
    program = context.createProgram() ?? undefined;
    if (!program) throw new Error('Program allocation failed');
    context.attachShader(program, vertex);
    context.attachShader(program, fragment);
    context.linkProgram(program);
    context.deleteShader(vertex);
    context.deleteShader(fragment);
    if (!context.getProgramParameter(program, context.LINK_STATUS))
      throw new Error('WebGL link failed');
    const buffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, buffer);
    context.bufferData(
      context.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      context.STATIC_DRAW,
    );
    const location = context.getAttribLocation(program, 'position');
    context.enableVertexAttribArray(location);
    context.vertexAttribPointer(location, 2, context.FLOAT, false, 0, 0);
  }
  context.viewport(0, 0, options.width, options.height);
  context.useProgram(program);
  const texture = context.createTexture();
  context.activeTexture(context.TEXTURE0);
  context.bindTexture(context.TEXTURE_2D, texture);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
  context.texImage2D(
    context.TEXTURE_2D,
    0,
    context.RGBA,
    context.RGBA,
    context.UNSIGNED_BYTE,
    image,
  );
  context.uniform1i(context.getUniformLocation(program, 'image'), 0);
  context.uniform2f(
    context.getUniformLocation(program, 'stepSize'),
    1 / image.width,
    1 / image.height,
  );
  context.uniform1f(context.getUniformLocation(program, 'sharpness'), options.sharpness);
  context.uniform1i(
    context.getUniformLocation(program, 'quality'),
    options.mode === 'quality' ? 1 : 0,
  );
  context.drawArrays(context.TRIANGLES, 0, 6);
  context.flush();
  const result = glCanvas.transferToImageBitmap();
  context.deleteTexture(texture);
  return result;
}
const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<UpscaleRequest>) => void) | null;
  postMessage(message: UpscaleReply, transfer: Transferable[]): void;
};
let chain = Promise.resolve();
scope.onmessage = (event) => {
  const request = event.data;
  chain = chain.then(async () => {
    const started = performance.now();
    try {
      if (!navigator.gpu) gpuReason = 'WebGPU is not exposed in this graphics environment.';
      const { value: bitmap, backend } = await renderWithFallback(
        {
          webgpu: async () => {
            try {
              return await renderGPU(request.image, request.options);
            } catch (error) {
              gpuReason = error instanceof Error ? error.message : String(error);
              gpuFailed = true;
              device?.destroy();
              device = undefined;
              throw error;
            }
          },
          webgl: () => renderGL(request.image, request.options),
          smoothing: () => {
            const canvas = new OffscreenCanvas(request.options.width, request.options.height),
              context = canvas.getContext('2d');
            if (!context) throw new Error('No image renderer available');
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';
            context.drawImage(request.image, 0, 0, canvas.width, canvas.height);
            return canvas.transferToImageBitmap();
          },
        },
        !gpuFailed && Boolean(navigator.gpu),
        gl !== null,
      );
      scope.postMessage(
        {
          id: request.id,
          bitmap,
          backend,
          duration: performance.now() - started,
          ...(gpuReason ? { fallbackReason: gpuReason } : {}),
        },
        [bitmap],
      );
    } catch (error) {
      scope.postMessage(
        { id: request.id, error: error instanceof Error ? error.message : String(error) },
        [],
      );
    } finally {
      request.image.close();
    }
  });
};
