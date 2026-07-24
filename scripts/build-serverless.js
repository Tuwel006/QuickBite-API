/**
 * Bundles the entire NestJS app into a single Vercel-ready file
 * (api/server.js) with all TypeScript path aliases resolved at build time.
 *
 * This avoids the runtime path-resolution issues that happen when
 * serverless functions import source TypeScript with `@entities/...` etc.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

async function build() {
  // Resolve the tsconfig paths into esbuild's `alias` option
  const tsconfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'tsconfig.json'), 'utf8'),
  );
  const baseUrl = tsconfig.compilerOptions.baseUrl || '.';
  const aliases = {};
  for (const [alias, targets] of Object.entries(tsconfig.compilerOptions.paths || {})) {
    // tsconfig paths use a prefix-only syntax: { "@common/*": ["src/common/*"] }
    const key = alias.endsWith('/*') ? alias.slice(0, -2) : alias;
    const value = path.resolve(
      __dirname,
      '..',
      baseUrl,
      (targets[0] || '').replace(/\/\*$/, ''),
    );
    aliases[key] = value;
  }

  // Ensure the `dist/` directory exists — Vercel expects it as outputDirectory
  const distDir = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  console.log('🔨 Bundling for Vercel serverless...');
  console.log('   Aliases:', aliases);

  await esbuild.build({
    entryPoints: [path.join(__dirname, '..', 'api', 'source.ts')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    format: 'cjs',
    sourcemap: false,
    outfile: path.join(__dirname, '..', 'api', 'handler.js'),
    external: [
      // Native / optional — keep on node_modules at runtime
      '.env',
      'bcrypt',
      '@mapbox/node-pre-gyp',
      'mock-aws-s3',
      'aws-sdk',
      'nock',
      // Large Nest modules kept external to keep bundle size sane
      '@nestjs/microservices',
      '@nestjs/websockets',
      '@nestjs/platform-express',
      '@nestjs/swagger',
      '@nestjs/throttler',
      '@nestjs/passport',
      '@nestjs/jwt',
      '@nestjs/typeorm',
      '@nestjs/config',
      '@nestjs/common',
      '@nestjs/core',
      'typeorm',
      'pg',
      'class-validator',
      'class-transformer',
      'ioredis',
      'passport',
      'passport-jwt',
      'rxjs',
      'reflect-metadata',
      'uuid',
    ],
    alias: aliases,
    logLevel: 'info',
  });

  console.log('✅ Serverless bundle written to api/handler.js');
}

build().catch((err) => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});