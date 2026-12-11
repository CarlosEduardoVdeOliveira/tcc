import database from "../config/database.js";
import { createIdempotently } from "../utils/idempotentCreate.js";

const getTemperatureHumidity = async (req, res) => {
  try {
    const { beehiveId } = req.params;
    if (!beehiveId || isNaN(Number(beehiveId))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const records = await prisma.temperaturesHumidity.findMany({ where: { beehiveId: Number(beehiveId) } });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createTemperatureHumidity = async (req, res) => {
  try {
    const prisma = database.getClient();
    const { beehiveId, dateMeasurement, internalTemperature, externalTemperature, humidityInternal, humidityExternal, clientMutationId } = req.body;
    if (!beehiveId || !dateMeasurement) return res.status(400).json({ error: "Campos obrigatórios faltando" });
    const record = await createIdempotently(prisma, "temperaturesHumidity", {
        beehiveId: Number(beehiveId),
        dateMeasurement: new Date(dateMeasurement),
        internalTemperature: parseFloat(internalTemperature),
        externalTemperature: parseFloat(externalTemperature),
        humidityInternal: parseFloat(humidityInternal),
        humidityExternal: parseFloat(humidityExternal),
        clientMutationId,
      }, clientMutationId);
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateTemperatureHumidity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.temperaturesHumidity.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Registro não encontrado" });
    const { dateMeasurement, internalTemperature, externalTemperature, humidityInternal, humidityExternal } = req.body;
    const record = await prisma.temperaturesHumidity.update({
      where: { id: Number(id) },
      data: {
        ...(dateMeasurement && { dateMeasurement: new Date(dateMeasurement) }),
        ...(internalTemperature !== undefined && { internalTemperature: parseFloat(internalTemperature) }),
        ...(externalTemperature !== undefined && { externalTemperature: parseFloat(externalTemperature) }),
        ...(humidityInternal !== undefined && { humidityInternal: parseFloat(humidityInternal) }),
        ...(humidityExternal !== undefined && { humidityExternal: parseFloat(humidityExternal) }),
      },
    });
    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteTemperatureHumidity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(Number(id))) return res.status(400).json({ error: "ID inválido" });
    const prisma = database.getClient();
    const existing = await prisma.temperaturesHumidity.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: "Registro não encontrado" });
    await prisma.temperaturesHumidity.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const syncTemperatureHumidity = async (req, res) => {
  try {
    const records = req.body;
    if (!Array.isArray(records)) return res.status(400).json({ error: "Esperado array" });
    const prisma = database.getClient();
    const results = [];
    for (const r of records) {
      const isLocalId = !r.id || String(r.id).startsWith("local_");
      const { id, ...data } = r;
      delete data.isLocal;
      delete data.isSynced;
      delete data.remoteId;
      delete data.createdAt;
      delete data.updatedAt;
      if (data.dateMeasurement) data.dateMeasurement = new Date(data.dateMeasurement);
      if (data.beehiveId) data.beehiveId = Number(data.beehiveId);
      ['internalTemperature','externalTemperature','humidityInternal','humidityExternal'].forEach(k => {
        if (data[k] !== undefined) data[k] = parseFloat(data[k]);
      });
      if (isLocalId) {
        results.push(await createIdempotently(prisma, "temperaturesHumidity", data, data.clientMutationId));
      } else {
        results.push(await prisma.temperaturesHumidity.upsert({ where: { id: Number(id) }, update: data, create: data }));
      }
    }
    res.status(201).json({ message: "Registros sincronizados com sucesso", results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { getTemperatureHumidity, createTemperatureHumidity, updateTemperatureHumidity, deleteTemperatureHumidity, syncTemperatureHumidity };
