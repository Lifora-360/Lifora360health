// Soft warm glow that follows the cursor, drawn over the night valley.
struct Params { time: f32, aspect: f32, mouse: vec2f, strength: f32 }
@group(0) @binding(0) var<uniform> params: Params;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  var d = uv - params.mouse;
  d.x = d.x * params.aspect;
  let r = length(d);
  let pulse = 0.92 + 0.08 * sin(params.time * 1.7);
  let glow = exp(-r * r * 9.0) * params.strength * pulse;
  let warm = vec3f(1.0, 0.72, 0.42);
  return vec4f(warm * glow, glow);
}
