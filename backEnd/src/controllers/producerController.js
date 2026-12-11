import bcrypt from "bcryptjs";
import { z } from "zod";
import database from "../config/database.js";
import { producerSchema, producerUpdateSchema } from "../schemas/ProducerSchema.js";

// BUG FIX: usava "new PrismaClient()" — agora usa singleton

const getAllProducers = async (_req, res) => {
  try {
    const prisma = database.getClient();
    // Não retornar senhas
    const producers = await prisma.producer.findMany({
      select: { id: true, name: true, email: true, cpfCnpj: true, longitude: true, latitude: true, startDate: true, status: true },
    });
    res.json(producers);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produtores", details: error.message });
  }
};

const getProducerById = async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });
  try {
    const prisma = database.getClient();
    const producer = await prisma.producer.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, cpfCnpj: true, longitude: true, latitude: true, startDate: true, status: true, beehives: true },
    });
    if (!producer) return res.status(404).json({ error: "Produtor não encontrado" });
    res.json(producer);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produtor", details: error.message });
  }
};

const createProducer = async (req, res) => {
  try {
    const data = producerSchema.parse(req.body);
    const prisma = database.getClient();
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const producer = await prisma.producer.create({
      data: { ...data, password: hashedPassword },
      select: { id: true, name: true, email: true, cpfCnpj: true, longitude: true, latitude: true, startDate: true, status: true },
    });
    res.status(201).json(producer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: "error", message: "Dados inválidos", errors: error.errors });
    }
    // Erro de email/CPF duplicado
    if (error.code === 'P2002') {
      return res.status(409).json({ error: "Email ou CPF/CNPJ já cadastrado" });
    }
    res.status(500).json({ error: "Erro ao criar produtor", details: error.message });
  }
};

const updateProducer = async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

  // Verificar se o usuário autenticado pode editar este produtor
  if (req.user && req.user.id !== id) {
    return res.status(403).json({ error: "Não autorizado a editar este produtor" });
  }

  try {
    const data = producerUpdateSchema.partial().parse(req.body);
    const prisma = database.getClient();
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    const producer = await prisma.producer.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, cpfCnpj: true, longitude: true, latitude: true, startDate: true, status: true },
    });
    res.json(producer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: "error", message: "Dados inválidos", errors: error.errors });
    }
    res.status(500).json({ error: "Erro ao atualizar produtor", details: error.message });
  }
};

const deleteProducer = async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });
  try {
    const prisma = database.getClient();
    await prisma.producer.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: "Produtor não encontrado" });
    res.status(500).json({ error: "Erro ao deletar produtor", details: error.message });
  }
};

export default { getAllProducers, getProducerById, createProducer, updateProducer, deleteProducer };
