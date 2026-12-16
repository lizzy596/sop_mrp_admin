import React from 'react';

const DataTableSearch = ({ title, search, setSearch, isSearch }) => {
  return (
    <div className="row g-2 align-items-center">
      <div className="col-12 col-sm-4">
        <h3 className="m-0">{title}</h3>
      </div>
      <div className="col-12 col-sm-8">
        {isSearch && (
          <form className="w-100" onSubmit={(e) => e.preventDefault()}>
            <input
              type="search"
              className="form-control"
              placeholder="Search..."
              aria-label="Search"
              onChange={(e) => setSearch(e.target.value)}
              value={search}
            />
          </form>
        )}
      </div>
    </div>
  );
};

export default DataTableSearch;
