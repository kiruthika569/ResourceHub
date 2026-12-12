import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

const colors = {
  approved: '#2f9b61',
  pending: '#dda12d',
  rejected: '#d34c4c',
  cancelled: '#9aa3b2',
}

export default function StatusChart({ counts }) {
  const data = Object.entries(colors).map(([name, color]) => ({
    name,
    value: counts?.[`${name}Bookings`] || 0,
    color,
  }))
  const total = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <div className="status-chart">
      {total ? (
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={76} paddingAngle={3} stroke="none">
              {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip formatter={(value, name) => [value, `${name[0].toUpperCase()}${name.slice(1)}`]} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="chart-empty">No booking activity yet</div>
      )}
      <div className="chart-legend">
        {data.map((item) => <span key={item.name}><i style={{ backgroundColor: item.color }} />{item.name}<strong>{item.value}</strong></span>)}
      </div>
    </div>
  )
}
