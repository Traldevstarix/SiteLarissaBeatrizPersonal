// netlify/functions/payment-webhook.js
exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || '{}')
    if (body.type !== 'payment') return { statusCode: 200, body: 'OK' }

    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      return { statusCode: 200, body: 'OK (demo mode)' }
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${body.data.id}`, {
      headers: { 'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}` }
    })
    const payment = await mpRes.json()

    if (payment.status === 'approved') {
      const { package_id, user_id } = payment.metadata

      const { createClient } = require('@supabase/supabase-js')
      const supabase = createClient(
        process.env.VITE_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )

      await supabase.from('purchases').upsert({
        user_id,
        package_id,
        status: 'active',
        payment_method: 'pix',
        payment_id: String(payment.id),
        amount: payment.transaction_amount,
      }, { onConflict: 'user_id,package_id' })

      console.log(`Access granted: user ${user_id} -> package ${package_id}`)
    }

    return { statusCode: 200, body: 'OK' }
  } catch (error) {
    console.error('Webhook error:', error)
    return { statusCode: 500, body: error.message }
  }
}
