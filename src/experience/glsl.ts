export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){return n3(p)*.5+n3(p*2.03+7.)*.25+n3(p*4.1+3.)*.125;}`
/** Estúdio claro e escuro, misturados por uDark. */
export const ENV = `
uniform samplerCube uCubeL,uCubeD;uniform float uDark,uEnvRot,uEnvI;
vec3 env(vec3 d,float lod){float c=cos(uEnvRot),s=sin(uEnvRot);d.xz=mat2(c,-s,s,c)*d.xz;d.x=-d.x;return mix(textureLod(uCubeL,d,lod).rgb,textureLod(uCubeD,d,lod).rgb,uDark)*uEnvI;}`
export const OUT = `
#include <colorspace_fragment>`
