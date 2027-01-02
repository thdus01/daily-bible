import { useEffect, useRef, useState } from 'react'

let show = null
// 확인 창을 띄우고 사용자가 고른 값(true/false)을 돌려줍니다. otherLabel을 주면 버튼이 하나 늘고, 누르면 'other'를 돌려줍니다.
export const ask = (message, okLabel = '확인', otherLabel) =>
  new Promise((resolve) => (show ? show({ message, okLabel, otherLabel, resolve }) : resolve(false)))

export function ConfirmHost() {
  const [item, setItem] = useState(null)
  const ref = useRef(null)
  useEffect(() => {
    show = setItem
    return () => {
      show = null
    }
  }, [])
  useEffect(() => {
    if (item) ref.current.showModal()
  }, [item])
  const finish = (value) => {
    item.resolve(value)
    setItem(null)
  }
  if (!item) return null
  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-message"
      onCancel={(e) => {
        e.preventDefault()
        finish(false)
      }}
      className="m-auto w-[min(24rem,calc(100vw-2.5rem))] rounded-3xl bg-surface p-6 text-ink backdrop:bg-black/50"
    >
      <p id="confirm-message" className="leading-relaxed whitespace-pre-line">{item.message}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="btn" autoFocus onClick={() => finish(false)}>취소</button>
        {item.otherLabel && <button className="btn" onClick={() => finish('other')}>{item.otherLabel}</button>}
        <button className="btn-primary" onClick={() => finish(true)}>{item.okLabel}</button>
      </div>
    </dialog>
  )
}
