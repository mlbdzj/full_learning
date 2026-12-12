import { useEffect, useState } from 'react'

type BalanceInfo = {
  currency: 'CNY' | 'USD'
  total_balance: string
  granted_balance: string
  topped_up_balance: string
}

type BalanceResponse = {
  is_available: boolean
  balance_infos: BalanceInfo[]
}

const formatMoney = (value: string, currency: string) =>
  new Intl.NumberFormat('zh-CN', { style: 'currency', currency }).format(
    Number(value),
  )

const describeError = (e: unknown) =>
  e instanceof Error ? e.message : '请求失败'

async function requestBalance(): Promise<BalanceResponse> {
  const res = await fetch('/api/balance')
  if (!res.ok) {
    let message = `接口返回 ${res.status}`
    try {
      const body = (await res.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') message = body.detail
    } catch {
      // 非 JSON 错误体，保留默认提示
    }
    throw new Error(message)
  }
  return (await res.json()) as BalanceResponse
}

export default function BalanceCard() {
  const [data, setData] = useState<BalanceResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    requestBalance()
      .then(setData)
      .catch((e: unknown) => setError(describeError(e)))
      .finally(() => setLoading(false))
  }, [])

  const retry = () => {
    setLoading(true)
    setError('')
    requestBalance()
      .then(setData)
      .catch((e: unknown) => setError(describeError(e)))
      .finally(() => setLoading(false))
  }

  return (
    <div className="balance-card">
      <h2>DeepSeek 余额</h2>

      {loading && <p className="balance-muted">查询中…</p>}

      {!loading && error && (
        <p className="balance-error">
          查询失败：{error}{' '}
          <button type="button" onClick={retry}>
            重试
          </button>
        </p>
      )}

      {!loading && !error && data && (
        <>
          <p>
            账户状态：
            <strong>{data.is_available ? '可用' : '余额不足'}</strong>
          </p>
          {data.balance_infos.map((info) => (
            <dl key={info.currency} className="balance-rows">
              <dt>总余额（{info.currency}）</dt>
              <dd>{formatMoney(info.total_balance, info.currency)}</dd>
              <dt>赠送余额</dt>
              <dd>{formatMoney(info.granted_balance, info.currency)}</dd>
              <dt>充值余额</dt>
              <dd>{formatMoney(info.topped_up_balance, info.currency)}</dd>
            </dl>
          ))}
        </>
      )}
    </div>
  )
}
