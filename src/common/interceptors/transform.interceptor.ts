import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { map, Observable } from "rxjs";



export interface Response<T> {
    success: boolean;
    data: T;
    message?: string;
    timestamp: string;
}

@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
    private getDefaultMessage(method: string, statusCode: number): string {
        const messages: Record<string, Record<number, string>> = {
            GET: {
                200: 'Data retrieved successfully',
            },
            POST: {
                201: 'Created successfully',
            },
            PATCH: {
                200: 'Updated successfully',
            },
            PUT: {
                200: 'Updated successfully',
            },
            DELETE: {
                200: 'Deleted successfully',
                204: 'Deleted successfully',
            },
        };

        return messages[method]?.[statusCode] || "operation is done with no error.";
    }

    intercept(context: ExecutionContext, next: CallHandler<T>): any {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();

        return next.handle().pipe(
            map((data) => {

                // handel 204 code to 200
                if (response.statusCode === 204) {
                    response.statusCode = 200;
                    return {
                        success: true,
                        data: null,
                        message: this.getDefaultMessage(request.method, 204),
                        timestamp: new Date().toISOString(),
                    };
                }

                // handel null or undefined body
                if (data === null || data === undefined) {
                    response.statusCode = 200;
                    return {
                        success: true,
                        data: null,
                        message: this.getDefaultMessage(request.method, 204),
                        timestamp: new Date().toISOString(),
                    }
                }

                // handel default response
                return {
                    success: true,
                    data: data,
                    message: this.getDefaultMessage(request.method, response.statusCode),
                    timestamp: new Date().toISOString(),
                }
            })
        )
    }
}