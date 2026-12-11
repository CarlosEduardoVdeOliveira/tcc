import database from "../config/database.js";
import { createIdempotently } from "../utils/idempotentCreate.js";

const getProductionHoney = async (req, res) => {
  try {
    const { beehiveId } = req.params;
    if (!beehiveId || isNaN(Number(beehiveId))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const productions = await prisma.productionHoney.findMany({ where: { beehiveId: Number(beehiveId) } });
    res.json(productions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createProductionHoney = async (req, res) => {
  try {
    const prisma = database.getClient();
    const { beehiveId, dateCollection, amount, quality, observations, clientMutationId } = req.body;
    if (!beehiveId || !dateCollection || !amount || !quality) {
      return res.status(400).json({ error: "Campos obrigatórios faltando" });
    }
    const production = await createIdempotently(prisma, "productionHoney", {
        beehiveId: Number(beehiveId),
        dateCollection: new Date(dateCollection),
        amount: parseFloat(amount),
        quality,
        observations,
        clientMutationId,
      }, clientMutationId);
    res.status(201).json(production);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateProductionHoney = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.productionHoney.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Produção não encontrada" });
    const { dateCollection, amount, quality, observations } = req.body;
    const production = await prisma.productionHoney.update({
      where: { id: Number(id) },
      data: {
        ...(dateCollection && { dateCollection: new Date(dateCollection) }),
        ...(amount !== undefined && { amount: parseFloat(amount) }),
        ...(quality && { quality }),
        ...(observations !== undefined && { observations }),
      },
    });
    res.json(production);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteProductionHoney = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.productionHoney.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Produção não encontrada" });
    await prisma.productionHoney.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncProductionsHoney = async (req, res) => {
  try {
    const productions = req.body;
    if (!Array.isArray(productions)) return res.status(400).json({ error: "Esperado array" });
    const prisma = database.getClient();
    const results = [];
    for (const p of productions) {
      const isLocalId = !p.id || String(p.id).startsWith("local_");
      const { id, ...data } = p;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;
      if (data.dateCollection) data.dateCollection = new Date(data.dateCollection);
      if (data.beehiveId) data.beehiveId = Number(data.beehiveId);
      if (data.amount) data.amount = parseFloat(data.amount);
      if (isLocalId) {
        results.push(await createIdempotently(prisma, "productionHoney", data, data.clientMutationId));
      } else {
        results.push(await prisma.productionHoney.upsert({ where: { id: Number(id) }, update: data, create: data }));
      }
    }
    res.status(201).json({ message: "Produções sincronizadas com sucesso", results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { getProductionHoney, createProductionHoney, updateProductionHoney, deleteProductionHoney, syncProductionsHoney };
