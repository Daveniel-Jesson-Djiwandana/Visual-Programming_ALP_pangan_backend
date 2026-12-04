import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma'
import type { LoginInput, RegisterInput } from '../validations/auth.validation'

export class EmailTakenError extends Error {}
export class InvalidKabkotaError extends Error {}

const SALT_ROUNDS = 10
const TOKEN_EXPIRES_IN = '7d'

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not set')
  }
  return secret
}

export const authService = {
  async register(input: RegisterInput) {
    const sudahAda = await prisma.user.findUnique({ where: { email: input.email } })
    if (sudahAda) {
      throw new EmailTakenError()
    }

    if (input.kabkotaDefault) {
      const kabkota = await prisma.kabkota.findUnique({ where: { kode: input.kabkotaDefault } })
      if (!kabkota) {
        throw new InvalidKabkotaError()
      }
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS)
    const user = await prisma.user.create({
      data: {
        nama: input.nama,
        email: input.email,
        passwordHash,
        kabkotaDefault: input.kabkotaDefault ?? null,
      },
    })
    return { id: user.id, nama: user.nama, email: user.email, kabkotaDefault: user.kabkotaDefault }
  },

  // null berarti email atau password salah (sengaja tidak dibedakan)
  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({ where: { email: input.email } })
    if (!user || user.passwordHash === '') {
      return null
    }
    const cocok = await bcrypt.compare(input.password, user.passwordHash)
    if (!cocok) {
      return null
    }
    const accessToken = jwt.sign({}, getJwtSecret(), { subject: user.id, expiresIn: TOKEN_EXPIRES_IN })
    return { accessToken }
  },

  // Mengembalikan userId kalau token valid, null kalau tidak
  verifyToken(token: string): string | null {
    try {
      const payload = jwt.verify(token, getJwtSecret())
      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        return null
      }
      return payload.sub
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return null
      }
      throw error
    }
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nama: true, email: true, kabkotaDefault: true },
    })
    return user
  },
}
