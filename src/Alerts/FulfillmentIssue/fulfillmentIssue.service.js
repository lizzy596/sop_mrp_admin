import authHttp from "../../Auth/authHttp.service";
import queryString from "query-string";

export function getAllFulfillmentIssues(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/fulfillment-issues?${query}`)
}

const fulfillmentIssueService = {
  getAllFulfillmentIssues,

};

export default fulfillmentIssueService;