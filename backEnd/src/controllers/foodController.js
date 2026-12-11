import database from "../config/database.js";
import { createIdempotently } from "../utils/idempotentCreate.js";

const getFood = async (req, res) => {
  try {
    const { beehiveId } = req.params;
    if (!beehiveId || isNaN(Number(beehiveId))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const foods = await prisma.food.findMany({ where: { beehiveId: Number(beehiveId) } });
    res.json(foods);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createFood = async (req, res) => {
  try {
    const prisma = database.getClient();
    const { beehiveId, dateFeeding, typeFood, amount, observations, clientMutationId } = req.body;
    if (!beehiveId || !dateFeeding || !typeFood || !amount) {
      return res.status(400).json({ error: "Campos obrigatórios faltando" });
    }
    const food = await createIdempotently(prisma, "food", {
        beehiveId: Number(beehiveId),
        dateFeeding: new Date(dateFeeding),
        typeFood,
        amount: parseFloat(amount),
        observations,
        clientMutationId,
      }, clientMutationId);
    res.status(201).json(food);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateFood = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.food.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Alimentação não encontrada" });
    const { dateFeeding, typeFood, amount, observations } = req.body;
    const food = await prisma.food.update({
      where: { id: Number(id) },
      data: {
        ...(dateFeeding && { dateFeeding: new Date(dateFeeding) }),
        ...(typeFood && { typeFood }),
        ...(amount !== undefined && { amount: parseFloat(amount) }),
        ...(observations !== undefined && { observations }),
      },
    });
    res.json(food);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteFood = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.food.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Alimentação não encontrada" });
    await prisma.food.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncFoods = async (req, res) => {
  try {
    const foods = req.body;
    if (!Array.isArray(foods)) return res.status(400).json({ error: "Esperado array" });
    const prisma = database.getClient();
    const results = [];
    for (const f of foods) {
      const isLocalId = !f.id || String(f.id).startsWith("local_");
      const { id, ...data } = f;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;
      if (data.dateFeeding) data.dateFeeding = new Date(data.dateFeeding);
      if (data.beehiveId) data.beehiveId = Number(data.beehiveId);
      if (data.amount) data.amount = parseFloat(data.amount);
      if (isLocalId) {
        results.push(await createIdempotently(prisma, "food", data, data.clientMutationId));
      } else {
        results.push(await prisma.food.upsert({ where: { id: Number(id) }, update: data, create: data }));
      }
    }
    res.status(201).json({ message: "Alimentações sincronizadas com sucesso", results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { getFood, createFood, updateFood, deleteFood, syncFoods };
