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
                200: 'اطلاعات با موفقیت دریافت شد',
            },
            POST: {
                201: 'رکورد با موفقیت ایجاد شد',
            },
            PATCH: {
                200: 'رکورد با موفقیت به‌روزرسانی شد',
            },
            PUT: {
                200: 'رکورد با موفقیت به‌روزرسانی شد',
            },
            DELETE: {
                200: 'رکورد با موفقیت حذف شد',
                204: 'رکورد با موفقیت حذف شد',
            },
        };

        return messages[method]?.[statusCode] || 'عملیات با موفقیت انجام شد';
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