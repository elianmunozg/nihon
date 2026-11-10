/** Original Nihon WebGL fallback: bicubic reconstruction and bounded edge sharpening. */
export const vertexGL = `attribute vec2 position;varying vec2 uv;void main(){uv=vec2((position.x+1.0)*0.5,(1.0-position.y)*0.5);gl_Position=vec4(position,0.0,1.0);}`;
export const fragmentGL = `precision highp float;
varying vec2 uv;uniform sampler2D image;uniform vec2 stepSize;uniform float sharpness;uniform bool quality;
float cubic(float x){x=abs(x);return x<=1.0?1.5*x*x*x-2.5*x*x+1.0:x<2.0?-0.5*x*x*x+2.5*x*x-4.0*x+2.0:0.0;}
vec3 sampleCubic(vec2 point){vec2 p=point/stepSize-0.5;vec2 base=floor(p);vec2 f=fract(p);vec3 sum=vec3(0.0);float weight=0.0;for(int y=-1;y<=2;y++){for(int x=-1;x<=2;x++){float w=cubic(float(x)-f.x)*cubic(float(y)-f.y);sum+=texture2D(image,(base+vec2(float(x),float(y))+0.5)*stepSize).rgb*w;weight+=w;}}return sum/weight;}
void main(){vec3 center=quality?sampleCubic(uv):texture2D(image,uv).rgb;vec3 n=texture2D(image,uv+vec2(0.0,stepSize.y)).rgb;vec3 s=texture2D(image,uv-vec2(0.0,stepSize.y)).rgb;vec3 e=texture2D(image,uv+vec2(stepSize.x,0.0)).rgb;vec3 w=texture2D(image,uv-vec2(stepSize.x,0.0)).rgb;vec3 color=center+(center-(n+s+e+w)*0.25)*sharpness*0.65;gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);}`;
export const presentWGSL = `
struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
}
@vertex fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
  var positions = array<vec2<f32>,3>(vec2<f32>(-1.0,-1.0),vec2<f32>(3.0,-1.0),vec2<f32>(-1.0,3.0));
  var result: VertexOutput;
  let point=positions[index];
  result.position=vec4<f32>(point,0.0,1.0);
  result.uv=vec2<f32>((point.x+1.0)*0.5,(1.0-point.y)*0.5);
  return result;
}
@group(0) @binding(0) var pageTexture: texture_2d<f32>;
@group(0) @binding(1) var pageSampler: sampler;
@fragment fn fs(input: VertexOutput) -> @location(0) vec4<f32> {
  return vec4<f32>(textureSample(pageTexture,pageSampler,input.uv).rgb,1.0);
}`;
