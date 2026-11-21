import { USER_STATUS } from '../model/user-status'

const STATUS_COPY = Object.freeze({
  [USER_STATUS.active]: {
    label: 'Ativo',
    className: 'pill',
  },
  [USER_STATUS.disabled]: {
    label: 'Desativado',
    className: 'pill',
  },
})

export default function UserStatusBadge({ status }) {
  const normalized =
    typeof status === 'string' && status.trim().toLowerCase()
      ? status.trim().toLowerCase()
      : USER_STATUS.active
  const copy = STATUS_COPY[normalized] ?? STATUS_COPY[USER_STATUS.active]

  return <span className={copy.className}>{copy.label}</span>
}

