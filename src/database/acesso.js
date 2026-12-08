// database/acesso.js
// Conferência de acesso do administrador, usada por todas as funções do painel
// (peças, pedidos, cupons, devoluções e administradores).
//
// Por que conferir de novo aqui, se a rota já é protegida (RotaAdmin)? Porque num
// sistema real isto roda no servidor, e o servidor nunca confia só no que a tela diz.

export const ERRO_ACESSO = { ok: false, erro: "Só o administrador pode fazer isso. Entre de novo." };

// Recebe o banco já aberto e o id de quem está pedindo
export const ehAdmin = async (db, adminId) => (await db.get("usuarios", adminId))?.perfil === "admin";
