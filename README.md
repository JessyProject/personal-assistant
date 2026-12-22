```
npm install
npm run dev
```

```
open http://localhost:3000
```

## Webhook Telegram

Le bot répond aux messages texte et aux légendes via `gpt-oss-20b`. Trigger.dev conserve le transcript dans son stockage d’objets et restaure le contexte par conversation Telegram et par sujet.

1. Dans l’environnement Trigger.dev cible, définissez `TELEGRAM_BOT_TOKEN`, `NEON_AI_GATEWAY_BASE_URL` et `NEON_AI_GATEWAY_TOKEN`.
2. Déployez les tâches avec `npx trigger.dev@4.9.10 deploy` pour la production, ou démarrez le worker avec `npx trigger.dev@4.9.10 dev` pour le développement.
3. Dans **Webhooks**, ouvrez l’endpoint `telegram`, copiez son URL HTTPS et définissez son secret. Utilisez la même valeur dans le fichier local `.env` sous `TELEGRAM_WEBHOOK_SECRET` (ou `TELEGRAME_WEBHOOK_SECRET` pour les configurations existantes). Telegram accepte 1 à 256 caractères parmi `A-Z`, `a-z`, `0-9`, `_` et `-`.
4. Depuis la racine du projet, enregistrez l’URL avec PowerShell. Telegram utilise un seul webhook par bot. L’enregistrement remplace l’URL précédente.

```powershell
$env:TELEGRAM_WEBHOOK_URL = Read-Host 'URL HTTPS du webhook Trigger.dev'
@'
const token = process.env.TELEGRAM_BOT_TOKEN
const secret = process.env.TELEGRAME_WEBHOOK_SECRET || process.env.TELEGRAM_WEBHOOK_SECRET
const url = process.env.TELEGRAM_WEBHOOK_URL
if (!token || !secret || !url) throw new Error('Configuration Telegram manquante')

const api = `https://api.telegram.org/bot${token}`
const response = await fetch(`${api}/setWebhook`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url, secret_token: secret, allowed_updates: ['message'] }),
})
const result = await response.json()
if (!response.ok || !result.ok) throw new Error(`setWebhook a échoué (${response.status})`)

const info = await fetch(`${api}/getWebhookInfo`).then(response => response.json())
if (!info.ok || info.result.url !== url) throw new Error('URL du webhook non confirmée')
console.log(`Webhook confirmé : ${info.result.url}`)
'@ | node --env-file=.env --input-type=module -
```

Envoyez deux messages au bot dans la même conversation pour vérifier la réponse et la mémoire. Les livraisons et le transcript sont visibles dans **Webhooks** et **Sessions** sur Trigger.dev.
