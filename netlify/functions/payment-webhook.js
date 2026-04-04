// netlify/functions/payment-webhook.js
// Recebe notificações do Mercado Pago e libera acesso

const { createClient } = require('@supabase/supabase-js')
const { MercadoPagoConfig, Payment } = require('mercadopago')

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role para write privilegiado
)

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || '{}')

    // Mercado Pago envia { type: 'payment', data: { id: '...' } }
    if (body.type !== 'payment') {
      return { statusCode: 200, body: 'OK' }
    }

    const client = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN })
    const paymentApi = new Payment(client)
    const payment = await paymentApi.get({ id: body.data.id })

    if (payment.status === 'approved') {
      const { package_id, user_id } = payment.metadata

      // Liberar acesso no Supabase
      await supabase.from('purchases').upsert({
        user_id,
        package_id,
        status: 'active',
        payment_method: 'pix',
        payment_id: String(payment.id),
        amount: payment.transaction_amount,
      }, { onConflict: 'user_id,package_id' })

      console.log(`✅ Access granted: user ${user_id} -> package ${package_id}`)
    }

    return { statusCode: 200, body: 'OK' }
  } catch (error) {
    console.error('Webhook error:', error)
    return { statusCode: 500, body: error.message }
  }
}
