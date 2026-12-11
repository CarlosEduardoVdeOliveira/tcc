// BUG FIX: loginApi tinha múltiplas funções de debug com IPs hardcoded (10.0.2.2 e 192.168.15.22)
// Simplificado para usar o Api singleton com URL dinâmica
import { Api } from "./api.js";

export const login = (data) => Api.post("/login", data);
