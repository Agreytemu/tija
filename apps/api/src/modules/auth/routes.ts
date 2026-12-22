import argon2 from "argon2";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { env } from "../../config/env.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72),
});

function validationError(error: z.ZodError) {
  return {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Invalid request",
      details: error.flatten(),
    },
  };
}

export async function authRoutes(app: FastifyInstance) {
  app.post("/api/v1/auth/register", async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error));

    const existing = await app.prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      return reply.code(409).send({
        success: false,
        error: { code: "EMAIL_EXISTS", message: "Email is already registered" },
      });
    }

    const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    const user = await app.prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
      },
      select: { id: true, name: true, email: true },
    });

    return reply.code(201).send({
      success: true,
      data: { user },
    });
  });

  app.post("/api/v1/auth/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error));

    const user = await app.prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
    const valid = user ? await argon2.verify(user.passwordHash, parsed.data.password) : false;
    if (!user || !valid) {
      return reply.code(401).send({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" },
      });
    }

    const accessToken = app.jwt.sign(
      { sub: user.id, email: user.email },
      { expiresIn: env.ACCESS_TOKEN_TTL },
    );

    return {
      success: true,
      data: {
        accessToken,
        user: { id: user.id, name: user.name, email: user.email },
      },
    };
  });
}
