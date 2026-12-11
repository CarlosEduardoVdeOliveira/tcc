import database from "../config/database.js";
import { createIdempotently } from "../utils/idempotentCreate.js";

const getDisease = async (req, res) => {
  try {
    const { beehiveId } = req.params;
    if (!beehiveId || isNaN(Number(beehiveId))) {
      return res.status(400).json({ error: "ID da colmeia inválido" });
    }
    const prisma = database.getClient();
    const diseases = await prisma.disease.findMany({
      where: { beehiveId: Number(beehiveId) },
    });
    res.json(diseases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createDisease = async (req, res) => {
  try {
    const prisma = database.getClient();
    const { beehiveId, dateDiagnosis, diseasePrague, treatment, observations, clientMutationId } = req.body;
    if (!beehiveId || !dateDiagnosis || !diseasePrague || !treatment) {
      return res.status(400).json({ error: "Campos obrigatórios faltando" });
    }
    const disease = await createIdempotently(prisma, "disease", {
        beehiveId: Number(beehiveId),
        dateDiagnosis: new Date(dateDiagnosis),
        diseasePrague,
        treatment,
        observations,
        clientMutationId,
      }, clientMutationId);
    res.status(201).json(disease);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateDisease = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.disease.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Doença não encontrada" });
    const { dateDiagnosis, diseasePrague, treatment, observations } = req.body;
    const disease = await prisma.disease.update({
      where: { id: Number(id) },
      data: {
        ...(dateDiagnosis && { dateDiagnosis: new Date(dateDiagnosis) }),
        ...(diseasePrague && { diseasePrague }),
        ...(treatment && { treatment }),
        ...(observations !== undefined && { observations }),
      },
    });
    res.json(disease);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteDisease = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.disease.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Doença não encontrada" });
    await prisma.disease.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncDiseases = async (req, res) => {
  try {
    const diseases = req.body;
    if (!Array.isArray(diseases)) return res.status(400).json({ error: "Esperado array" });
    const prisma = database.getClient();
    const results = [];
    for (const d of diseases) {
      const isLocalId = !d.id || String(d.id).startsWith("local_");
      const { id, ...data } = d;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;
      if (data.dateDiagnosis) data.dateDiagnosis = new Date(data.dateDiagnosis);
      if (data.beehiveId) data.beehiveId = Number(data.beehiveId);
      if (isLocalId) {
        results.push(await createIdempotently(prisma, "disease", data, data.clientMutationId));
      } else {
        results.push(await prisma.disease.upsert({ where: { id: Number(id) }, update: data, create: data }));
      }
    }
    res.status(201).json({ message: "Doenças sincronizadas com sucesso", results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { getDisease, createDisease, updateDisease, deleteDisease, syncDiseases };
