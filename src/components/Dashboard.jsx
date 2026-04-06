// src/components/Dashboard.jsx
import React, { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Paper,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableSortLabel,
  Switch,
  FormControlLabel,
} from "@mui/material";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

export default function Dashboard() {
  const [analytics, setAnalytics] = useState([]);
  const [dimension, setDimension] = useState("category");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [drill, setDrill] = useState([]);
  const [sortConfig, setSortConfig] = useState({
    key: "label",
    direction: "asc",
  });
  const [loading, setLoading] = useState(false);
  const [showChart, setShowChart] = useState(true);
  const [showonlymatch, setShowOnlyMatch] = useState(false);

  const [filters, setFilters] = useState({
    category: "",
    skill: "",
    country: "",
    weekday: "",
    week: "",
    hour: "",
  });

  const [timezone, setTimeZone] = useState("UTC+0");

  const [options, setOptions] = useState({
    categories: [],
    skills: [],
    countries: [],
    weekdays: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    weeks: [],
    hours: Array.from({ length: 24 }, (_, i) => i),
    timezones: Array.from(
      { length: 25 },
      (_, i) => `UTC${i - 12 >= 0 ? "+" : ""}${i - 12}`,
    ),
  });

  const WEEKDAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  // Fetch dynamic filter options
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const [catRes, skillRes, countryRes] = await Promise.all([
          fetch("http://localhost:5000/api/filters/categories"),
          fetch("http://localhost:5000/api/filters/skills"),
          fetch("http://localhost:5000/api/filters/countries"),
        ]);
        const [categories, skills, countries] = await Promise.all([
          catRes.json(),
          skillRes.json(),
          countryRes.json(),
        ]);
        setOptions((prev) => ({
          ...prev,
          categories,
          skills,
          countries,
        }));
      } catch (err) {
        console.error(err);
      }
    };
    fetchFilterOptions();
  }, []);

  // Fetch analytics data
  const fetchAnalytics = async (dim = dimension) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("dimension", dim);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.append(k, v);
      });

      const res = await fetch(
        `http://localhost:5000/api/analytics?${params.toString()}`,
      );
      const data = await res.json();
      const enriched = data.map((a) => ({
        ...a,
        ratio: a.projects > 0 ? a.bids / a.projects : 0,
      }));
      setAnalytics(enriched);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dimension]);

  const handleDrill = (item) => {
    console.log(item);
    if (dimension === "category") {
      setDrill([...drill, { dimension, analytics }]);
      setDimension("skill");
      setFilters({ ...filters, ...{ category: item.label } });
    } else if (dimension === "weekday") {
      setDrill([...drill, { dimension, analytics }]);
      setFilters({ ...filters, ...{ weekday: item.label } });
      setDimension("hour");
    } else if (dimension === "country") {
      setDrill([...drill, { dimension, analytics }]);
      setFilters({ ...filters, ...{ country: item.label } });
      setDimension("weekday");
    }
  };

  const handleBack = () => {
    if (!drill.length) return;
    const last = drill[drill.length - 1];
    setAnalytics(last.analytics);
    setDimension(last.dimension);
    setDrill(drill.slice(0, drill.length - 1));
  };

  const handleSort = (key) => {
    const isAsc = sortConfig.key === key && sortConfig.direction === "asc";
    setSortConfig({ key, direction: isAsc ? "desc" : "asc" });
  };

  const getLabel = (item) => {
    if (dimension === "weekday") return WEEKDAYS[((item.label % 7) + 6) % 7];
    return item.label;
  };

  let totalProjects = 0;
  let totalBids = 0;
  analytics.map((each) => {
    totalProjects += each.projects;
    totalBids += each.bids;
    return 0;
  });

  const matchData = (item) => {
    return (
      ((item.projects / totalProjects) * 100 > 1 &&
        item.bids / item.projects < 20) ||
      item.bids / item.projects < 10
    );
  };

  const displayData = showonlymatch ? analytics.filter(matchData) : analytics;

  let displayTotalProjects = 0;
  let displayTotalBids = 0;
  displayData.map((each) => {
    displayTotalProjects += each.projects;
    displayTotalBids += each.bids;
    return 0;
  });

  const sortedAnalytics = [...displayData].sort((a, b) => {
    const { key, direction } = sortConfig;
    let aValue = a[key];
    let bValue = b[key];
    if (typeof aValue === "string") aValue = aValue.toLowerCase();
    if (typeof bValue === "string") bValue = bValue.toLowerCase();
    if (aValue < bValue) return direction === "asc" ? -1 : 1;
    if (aValue > bValue) return direction === "asc" ? 1 : -1;
    return 0;
  });

  const chartData = {
    labels: displayData.map(getLabel).sort((a, b) => {
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    }),
    datasets: [
      {
        label: "Projects",
        data: displayData.map((a) => a.projects),
        backgroundColor: "rgba(75,192,192,0.6)",
      },
      {
        label: "Bids",
        data: displayData.map((a) => a.bids),
        backgroundColor: "rgba(255,99,132,0.6)",
      },
    ],
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* <Typography variant="h4" sx={{ mb: 2, textAlign: "center" }}>
        Freelancer Dashboard
      </Typography> */}

      {/* Filters */}
      <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
        <TextField
          label="Start Date"
          type="date"
          InputLabelProps={{ shrink: true }}
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <TextField
          label="End Date"
          type="date"
          InputLabelProps={{ shrink: true }}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Dimension</InputLabel>
          <Select
            value={dimension}
            label="Dimension"
            onChange={(e) => setDimension(e.target.value)}
          >
            <MenuItem value="category">Category</MenuItem>
            <MenuItem value="skill">Skill</MenuItem>
            <MenuItem value="hour">Hour</MenuItem>
            <MenuItem value="weekday">Weekday</MenuItem>
            <MenuItem value="week">Week</MenuItem>
            <MenuItem value="country">Country</MenuItem>

            <MenuItem value="year">Year</MenuItem>
            <MenuItem value="month">Month</MenuItem>
            <MenuItem value="day">Date</MenuItem>
            <MenuItem value="eachmonth">EachMonth</MenuItem>
            <MenuItem value="eachday">EachDay</MenuItem>
          </Select>
        </FormControl>
        {drill.length > 0 && (
          <Button variant="outlined" onClick={handleBack}>
            Back
          </Button>
        )}
        <FormControlLabel
          control={
            <Switch
              checked={showChart}
              onChange={() => setShowChart(!showChart)}
            />
          }
          label={showChart ? "Chart View" : "Table View"}
        />
        <FormControlLabel
          control={
            <Switch
              checked={showonlymatch}
              onChange={() => setShowOnlyMatch(!showonlymatch)}
            />
          }
          label={showonlymatch ? "Match" : "All"}
        />
        <Button
          key={"total"}
          variant="outlined"
          size="small"
          sx={{ mr: 1, mb: 1 }}
        >
          {"TotalProjects".charAt(0).toUpperCase() + "TotalProjects".slice(1)}:{" "}
          {totalProjects} /{" "}
          {"TotalBids".charAt(0).toUpperCase() + "TotalBids".slice(1)}:{" "}
          {totalBids}
        </Button>
      </Box>

      {/* Dynamic Filters */}
      <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={filters.category}
            label="Category"
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
          >
            <MenuItem value="">All</MenuItem>
            {options.categories.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Skill</InputLabel>
          <Select
            value={filters.skill}
            label="Skill"
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          >
            <MenuItem value="">All</MenuItem>
            {options.skills.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Country</InputLabel>
          <Select
            value={filters.country}
            label="Country"
            onChange={(e) =>
              setFilters({ ...filters, country: e.target.value })
            }
          >
            <MenuItem value="">All</MenuItem>
            {options.countries.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Weekday</InputLabel>
          <Select
            value={filters.weekday}
            label="Weekday"
            onChange={(e) =>
              setFilters({ ...filters, weekday: e.target.value })
            }
          >
            <MenuItem value="">All</MenuItem>
            {options.weekdays.map((d) => (
              <MenuItem key={d} value={d}>
                {d}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {dimension === "hour" && (
          <>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel>Hour</InputLabel>
              <Select
                value={filters.hour}
                label="Hour"
                onChange={(e) =>
                  setFilters({ ...filters, hour: e.target.value })
                }
              >
                <MenuItem value="">All</MenuItem>
                {options.hours.map((h) => (
                  <MenuItem key={h} value={h}>
                    {h}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </>
        )}
        <Button variant="contained" onClick={() => fetchAnalytics()}>
          Apply
        </Button>
        {dimension === "hour" && (
          <>
            <FormControl sx={{ minWidth: 150, marginLeft: "40%" }}>
              <InputLabel>Timezone</InputLabel>
              <Select
                value={timezone}
                label="Timezone"
                onChange={(e) => setTimeZone(e.target.value)}
              >
                {options.timezones.map((tz) => (
                  <MenuItem key={tz} value={tz}>
                    {tz}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </>
        )}
      </Box>

      {/* Show Applied Filters */}
      <Box sx={{ mb: 2 }}>
        {Object.entries(filters).map(([k, v]) =>
          v ? (
            <Button
              key={k}
              variant="outlined"
              size="small"
              sx={{ mr: 1, mb: 1 }}
              onClick={() => setFilters({ ...filters, [k]: "" })}
            >
              {k}: {v} &times;
            </Button>
          ) : null,
        )}
      </Box>

      {/* Chart */}
      {showChart && (
        <Paper sx={{ mb: 3, p: 2 }}>
          {loading ? (
            <Typography>Loading chart...</Typography>
          ) : (
            <Bar
              data={chartData}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: "top" },
                  title: {
                    display: true,
                    text: `${dimension.charAt(0).toUpperCase() + dimension.slice(1)} Analytics`,
                    align: "center",
                  },
                },
                onClick: (evt, element) => {
                  if (element.length > 0) {
                    handleDrill(analytics[element[0].index]);
                  }
                },
              }}
            />
          )}
        </Paper>
      )}

      {/* Table */}
      {!showChart && (
        <Paper sx={{ p: 2 }}>
          {loading ? (
            <Typography>Loading table...</Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <TableSortLabel
                        active={sortConfig.key === "label"}
                        direction={sortConfig.direction}
                      >
                        No
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortConfig.key === "label"}
                        direction={sortConfig.direction}
                        onClick={() => handleSort("label")}
                      >
                        {dimension.charAt(0).toUpperCase() + dimension.slice(1)}
                        ({displayData.length})
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortConfig.key === "projects"}
                        direction={sortConfig.direction}
                        onClick={() => handleSort("projects")}
                      >
                        Projects({displayTotalProjects})
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortConfig.key === "bids"}
                        direction={sortConfig.direction}
                        onClick={() => handleSort("bids")}
                      >
                        Bids({displayTotalBids})
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortConfig.key === "ratio"}
                        direction={sortConfig.direction}
                        onClick={() => handleSort("ratio")}
                      >
                        Bids / Projects(
                        {displayTotalProjects > 0
                          ? (displayTotalBids / displayTotalProjects).toFixed(2)
                          : "-"}
                        )
                      </TableSortLabel>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedAnalytics.map((a, i) => (
                    <TableRow
                      key={i}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => handleDrill(a)}
                    >
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        {dimension === "weekday"
                          ? WEEKDAYS[((a.label % 7) + 6) % 7]
                          : dimension === "hour"
                            ? (Number(a.label) + Number(timezone.substr(3))) %
                              24
                            : a.label}
                      </TableCell>
                      <TableCell>{a.projects}</TableCell>
                      <TableCell>{a.bids}</TableCell>
                      <TableCell>
                        {a.projects > 0 ? a.ratio.toFixed(2) : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      )}
    </Box>
  );
}
