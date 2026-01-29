import { ApiEndpoint, CoursePartial, CourseFull, CourseIndex, OptimizerInputSerializer, PaginatedResponse, OptimizerResult } from '../types';

export const searchCourses = async (
  baseUrl: string,
  query: string
): Promise<CoursePartial[]> => {
  if (!query || query.length < 2) return [];
  
  try {
    const url = new URL('/courses/', baseUrl);
    url.searchParams.append('code__icontains', query);
    url.searchParams.append('page_size', '10'); // Limit results for the dropdown

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Error fetching courses: ${response.statusText}`);
    }

    const data: PaginatedResponse<CoursePartial> = await response.json();
    return data.results;
  } catch (error) {
    console.error("Failed to search courses", error);
    throw error;
  }
};

export const getCourse = async (
  baseUrl: string,
  courseCode: string
): Promise<CourseFull> => {
  try {
    const url = new URL(`/courses/code/${courseCode}/`, baseUrl); // Updated path based on Swagger
    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Failed to fetch details for ${courseCode}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Error fetching course ${courseCode}`, error);
    throw error;
  }
};

export const generateSchedule = async (
  baseUrl: string,
  payload: OptimizerInputSerializer
): Promise<OptimizerResult> => {
  try {
    const url = new URL('/optimizer/optimize/', baseUrl);
    
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Optimization failed (${response.status}): ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Optimization error", error);
    throw error;
  }
};