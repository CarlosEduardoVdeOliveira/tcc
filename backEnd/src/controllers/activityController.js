import database from "../config/database.js";
import { createIdempotently } from "../utils/idempotentCreate.js";

// BUG FIXES:
// 1. Todos os controllers usavam "new PrismaClient()" criando múltiplas conexões — agora usa singleton
// 2. Status codes errados: "não encontrado" retornava 201 — corrigido para 404
// 3. Validações chegavam APÓS a operação (ex: deleteActivity verificava !id depois do delete)
// 4. getAllActivities: "if (!activities)" nunca seria falsy pois findMany retorna array
// 5. syncActivities: upsert com id local (string "local_xxx") causava erro no Prisma — corrigido

const getAllActivities = async (req, res) => {
  try {
    const prisma = database.getClient();
    const producerId = req.user.id;

    // Buscar apenas atividades do produtor autenticado (via colmeias)
    const activities = await prisma.activity.findMany({
      where: {
        beehive: { producerId },
      },
    });

    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getActivityById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const prisma = database.getClient();
    const activity = await prisma.activity.findUnique({
      where: { id: Number(id) },
      include: { beehive: true },
    });

    if (!activity) {
      return res.status(404).json({ error: "Atividade não encontrada" });
    }

    res.json(activity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getActivitiesByBeehiveId = async (req, res) => {
  try {
    const { beehiveId } = req.params;

    if (!beehiveId || isNaN(Number(beehiveId))) {
      return res.status(400).json({ error: "ID da colmeia inválido" });
    }

    const prisma = database.getClient();
    const activities = await prisma.activity.findMany({
      where: { beehiveId: Number(beehiveId) },
    });

    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createActivity = async (req, res) => {
  try {
    const prisma = database.getClient();
    const { beehiveId, dateActivity, typeActivity, descriptions, observations, clientMutationId } = req.body;

    if (!beehiveId || !dateActivity || !typeActivity || !descriptions) {
      return res.status(400).json({ error: "Campos obrigatórios faltando" });
    }

    const activity = await createIdempotently(prisma, "activity", {
        beehiveId: Number(beehiveId),
        dateActivity: new Date(dateActivity),
        typeActivity,
        descriptions,
        observations,
        clientMutationId,
      }, clientMutationId);

    res.status(201).json(activity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateActivity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const prisma = database.getClient();
    const existing = await prisma.activity.findUnique({ where: { id: Number(id) } });
    if (!existing) {
      return res.status(404).json({ error: "Atividade não encontrada." });
    }

    const { dateActivity, typeActivity, descriptions, observations } = req.body;
    const activity = await prisma.activity.update({
      where: { id: Number(id) },
      data: {
        ...(dateActivity && { dateActivity: new Date(dateActivity) }),
        ...(typeActivity && { typeActivity }),
        ...(descriptions && { descriptions }),
        ...(observations !== undefined && { observations }),
      },
    });

    res.json(activity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const prisma = database.getClient();
    const existing = await prisma.activity.findUnique({ where: { id: Number(id) } });
    if (!existing) {
      return res.status(404).json({ error: "Atividade não encontrada." });
    }

    await prisma.activity.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncActivities = async (req, res) => {
  try {
    const activities = req.body;

    if (!Array.isArray(activities)) {
      return res.status(400).json({ error: "Formato inválido: esperado array de atividades" });
    }

    const prisma = database.getClient();
    const results = [];

    for (const activity of activities) {
      const isLocalId = !activity.id || String(activity.id).startsWith("local_");
      const { id, ...data } = activity;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;

      // Converter datas
      if (data.dateActivity) data.dateActivity = new Date(data.dateActivity);
      if (data.beehiveId) data.beehiveId = Number(data.beehiveId);

      if (isLocalId) {
        // Criar novo registro
        const created = await createIdempotently(prisma, "activity", data, data.clientMutationId);
        results.push(created);
      } else {
        // Atualizar registro existente
        const updated = await prisma.activity.upsert({
          where: { id: Number(id) },
          update: data,
          create: data,
        });
        results.push(updated);
      }
    }

    res.status(201).json({ message: "Atividades sincronizadas com sucesso", results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default {
  getAllActivities,
  getActivityById,
  getActivitiesByBeehiveId,
  createActivity,
  updateActivity,
  deleteActivity,
  syncActivities,
};
