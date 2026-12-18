<<<<<<< HEAD
import { Search } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { EventCard } from '../components/EventCard.jsx';

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const format = searchParams.get('format') || 'all';
  const state = searchParams.get('state') || 'all';
  const sort = searchParams.get('sort') || 'default';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const qs = new URLSearchParams({
      search,
      format,
      state,
      sort,
      page: String(page),
      limit: '6',
    });

    apiRequest(`/events?${qs.toString()}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, format, state, sort, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'sort' && value === 'default')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    // Changing any filter or sort returns to page 1
    next.set('page', '1');
    setSearchParams(next);
  };

  const goToPage = (targetPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(targetPage));
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Events</h1>
          <p className="subtitle">Browse published workshops and competitions for Profile P08.</p>
        </div>
        <ClockBadge festival={data?.festival} />
      </div>

<<<<<<< HEAD
      <section className="card filter-card">
        <div className="filters-bar">
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="events-search">Title Search</label>
            <Search aria-hidden="true" size={18} />
=======
      <section className="card">
        <div className="filters-bar">
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="events-search">Title Search</label>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="events-search"
              type="search"
              value={search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search event title..."
            />
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="events-format">Format</label>
<<<<<<< HEAD
            <select id="events-format" value={format} onChange={(e) => updateFilter('format', e.target.value)}>
=======
            <select
              id="events-format"
              value={format}
              onChange={(e) => updateFilter('format', e.target.value)}
            >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              <option value="all">All</option>
              <option value="Workshop">Workshop</option>
              <option value="Competition">Competition</option>
            </select>
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="events-state">State</label>
<<<<<<< HEAD
            <select id="events-state" value={state} onChange={(e) => updateFilter('state', e.target.value)}>
=======
            <select
              id="events-state"
              value={state}
              onChange={(e) => updateFilter('state', e.target.value)}
            >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              <option value="all">All</option>
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
              <option value="Upcoming">Upcoming</option>
            </select>
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="events-sort">Sort</label>
<<<<<<< HEAD
            <select id="events-sort" value={sort} onChange={(e) => updateFilter('sort', e.target.value)}>
=======
            <select
              id="events-sort"
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
            >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              <option value="default">Default (Open / Closed / Upcoming)</option>
              <option value="closing_asc">Closing Time (Earliest First)</option>
              <option value="closing_desc">Closing Time (Latest First)</option>
              <option value="fee_asc">Entry Fee (Low to High)</option>
              <option value="fee_desc">Entry Fee (High to Low)</option>
            </select>
          </div>

          <div>
            <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Loading catalog...</div>
      ) : (
        <>
<<<<<<< HEAD
          <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.85rem' }}>
=======
          <div
            className="actions-row"
            style={{ justifyContent: 'space-between', marginBottom: '0.85rem' }}
          >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <strong data-testid="events-count">
              Showing {data?.totalMatching ?? 0} matching {data?.totalMatching === 1 ? 'event' : 'events'}
            </strong>
            <span className="subtitle">
              Page {data?.page ?? 1} of {data?.totalPages ?? 1}
            </span>
          </div>

          {!data?.events?.length ? (
            <div className="empty-state">
              <p style={{ marginTop: 0, fontWeight: 600 }}>No matching events found.</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearFilters}>
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid-3">
                {data.events.map((ev) => (
                  <EventCard key={ev.code} event={ev} />
                ))}
              </div>

              {data.totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={data.page <= 1}
                    onClick={() => goToPage(data.page - 1)}
                  >
                    Previous
                  </button>

                  <div className="actions-row">
                    {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
<<<<<<< HEAD
                        className={`btn btn-sm ${pageNum === data.page ? 'btn-primary' : 'btn-secondary'}`}
=======
                        className={`btn btn-sm ${
                          pageNum === data.page ? 'btn-primary' : 'btn-secondary'
                        }`}
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                        onClick={() => goToPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={data.page >= data.totalPages}
                    onClick={() => goToPage(data.page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
