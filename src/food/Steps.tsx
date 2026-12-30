import './recipes.css'

export const Steps = ({ steps }: { steps: string[] }) => (
  <ol className="recipe-steps">
    {steps.map((s) => (
      <li key={s}>{s}</li>
    ))}
  </ol>
)
