import { z } from 'zod';
import database from '../config/database.js';
import beehiveSchema from '../schemas/BeehiveSchema.js';
import { createIdempotently } from '../utils/idempotentCreate.js';

// BUG FIXES:
// 1. Usava "new PrismaClient()" — agora usa singleton
// 2. getAllBeehives: checava !beehives.length E beehives.length === 0 (duplicado), o if(!beehives.length) retornava [] corretamente mas o else nunca rodava
// 3. syncBeehives: IDs locais (string "local_xxx") quebravam upsert — corrigido para criar novos
// 4. Datas e tipos numéricos são normalizados antes de enviar ao Prisma

const getAllBeehives = async (req, res) => {
  try {
    const producerId = req.user.id;
    const prisma = database.getClient();

    const beehives = await prisma.beehive.findMany({
      where: { producerId },
    });

    res.json(beehives);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getBeehiveById = async (req, res) => {
  try {
    const { id } = req.params;
    const producerId = req.user.id;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const prisma = database.getClient();
    const beehive = await prisma.beehive.findFirst({
      where: { id: Number(id), producerId },
      include: {
        activities: true,
        productionsHoney: true,
        temperaturesHumidities: true,
        foods: true,
        diseases: true,
      },
    });

    if (!beehive) {
      return res.status(404).json({ error: 'Colmeia não encontrada' });
    }

    res.json(beehive);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createBeehive = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const data = beehiveSchema.parse(req.body);
    const producerId = req.user.id;
    const prisma = database.getClient();

    const beehive = await createIdempotently(
      prisma,
      "beehive",
      { ...data, producerId, clientMutationId: req.body.clientMutationId },
      req.body.clientMutationId
    );

    res.status(201).json(beehive);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', message: 'Dados inválidos', errors: error.errors });
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const findAllBeehivePerStatus = async (req, res) => {
  try {
    const { status } = beehiveSchema.pick({ status: true }).parse(req.body);
    const producerId = req.user.id;
    const prisma = database.getClient();

    const beehives = await prisma.beehive.findMany({
      where: { status, producerId },
    });

    if (beehives.length === 0) {
      return res.status(404).json({ error: 'Nenhuma colmeia encontrada com o status informado.' });
    }

    return res.status(200).json(beehives);
  } catch (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Erro ao filtrar colmeias por status.',
      errors: error?.errors || error.message,
    });
  }
};

const updateBeehive = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const data = beehiveSchema.parse(req.body);
    const producerId = req.user.id;
    const prisma = database.getClient();

    const existingBeehive = await prisma.beehive.findFirst({
      where: { id: Number(id), producerId },
    });

    if (!existingBeehive) {
      return res.status(404).json({ error: 'Colmeia não encontrada' });
    }

    const beehive = await prisma.beehive.update({
      where: { id: Number(id) },
      data,
    });

    res.json(beehive);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', message: 'Dados inválidos', errors: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
};

const deleteBeehive = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: 'ID da colmeia é obrigatório e deve ser um número' });
    }

    const producerId = req.user.id;
    const prisma = database.getClient();

    const deleted = await prisma.beehive.deleteMany({
      where: { id: Number(id), producerId },
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: 'Colmeia não encontrada ou não pertence ao produtor' });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncBeehives = async (req, res) => {
  try {
    const beehives = req.body;
    const producerId = req.user.id;

    if (!Array.isArray(beehives)) {
      return res.status(400).json({ error: 'Formato inválido. Esperado um array de colmeias.' });
    }

    const prisma = database.getClient();
    const results = [];

    for (const beehive of beehives) {
      const isLocalId = !beehive.id || String(beehive.id).startsWith("local_");
      const { id, ...data } = beehive;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;

      // Normalizar tipos
      if (data.startDate) data.startDate = new Date(data.startDate);
      if (data.latitude) data.latitude = parseFloat(data.latitude);
      if (data.longitude) data.longitude = parseFloat(data.longitude);

      if (isLocalId) {
        const created = await createIdempotently(
          prisma,
          "beehive",
          { ...data, producerId, clientMutationId: beehive.clientMutationId },
          beehive.clientMutationId
        );
        results.push(created);
      } else {
        const updated = await prisma.beehive.upsert({
          where: { id: Number(id) },
          update: { ...data, producerId },
          create: { ...data, producerId },
        });
        results.push(updated);
      }
    }

    res.status(201).json({ message: 'Colmeias sincronizadas com sucesso', results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default {
  getAllBeehives,
  getBeehiveById,
  createBeehive,
  findAllBeehivePerStatus,
  updateBeehive,
  deleteBeehive,
  syncBeehives,
};
