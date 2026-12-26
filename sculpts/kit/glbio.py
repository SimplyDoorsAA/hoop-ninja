import json, struct, numpy as np
CT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}; NC={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}
def load(p):
    b=open(p,"rb").read(); n=struct.unpack_from("<I",b,12)[0]; return json.loads(b[20:20+n]), bytearray(b[28+n:])
def view(J,B,i):
    A=J["accessors"][i]; V=J["bufferViews"][A["bufferView"]]; t=CT[A["componentType"]]; n=NC[A["type"]]; s=V.get("byteOffset",0)+A.get("byteOffset",0); st=V.get("byteStride") or n*t().nbytes
    return np.ndarray((A["count"],n),t,B,s,(st,t().nbytes))
def save(p,J,B):
    t=json.dumps(J,separators=(",",":")).encode(); t+=b" "*(-len(t)%4); B=B+b"\0"*(-len(B)%4)
    open(p,"wb").write(struct.pack("<4sII",b"glTF",2,28+len(t)+len(B))+struct.pack("<I4s",len(t),b"JSON")+t+struct.pack("<I4s",len(B),b"BIN\0")+bytes(B))
