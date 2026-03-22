#!/bin/bash
# Vizi — deploy para Vercel (rode na pasta onde descompactou)
# Precisa de Node.js instalado

echo "📦 Instalando Vercel CLI..."
npm install -g vercel --quiet

echo "🚀 Fazendo deploy..."
VERCEL_TOKEN="vcp_5QluXbVup92GloJ027NZwC3VQlp1wWx00eeEp86RvU9eOKYdyj27YkrU" \
vercel deploy --prod --yes \
  --token "vcp_5QluXbVup92GloJ027NZwC3VQlp1wWx00eeEp86RvU9eOKYdyj27YkrU" \
  --name vizi

echo "✅ Deploy concluído! URL acima."
