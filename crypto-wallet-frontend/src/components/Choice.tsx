interface Props<T extends string> {
  legend: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
  className?: string
  tone?: (value: T) => string
}

/** A row of buttons where one is always chosen. */
export default function Choice<T extends string>({ legend, options, value, onChange, className = '', tone }: Props<T>) {
  return (
    <fieldset className={`flex rounded-control bg-wing p-1 ${className}`}>
      <legend className="sr-only">{legend}</legend>
      {(Object.keys(options) as T[]).map((option) => (
        <label
          key={option}
          className={`flex-1 cursor-pointer rounded-[5px] px-3 py-1.5 text-center font-semibold has-focus-visible:outline-2 has-focus-visible:outline-star ${
            option === value ? (tone?.(option) ?? 'bg-quill text-moon') : 'text-mist hover:text-moon'
          }`}
        >
          <input
            type="radio"
            name={legend}
            checked={option === value}
            onChange={() => onChange(option)}
            className="sr-only"
          />
          {options[option]}
        </label>
      ))}
    </fieldset>
  )
}
