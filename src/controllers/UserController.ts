import * as Yup from 'yup';
import { LoginUserRequestBody } from "../entity/LoginUserRequestBody";
import { RegisterUserRequestBody } from "../entity/RegisterUserRequestBody";
import { UserAlreadyExistsError, UserService } from "../modules/user/services/UserService";
import { UserRepository } from "../repositories/UserRepository";
import { UserValidator } from "../validators/UserValidator";

// Só nome e mensagem: o erro inteiro pode carregar a senha (o do yup guarda o valor recebido)
function logError(context: string, error: unknown) {
    const { name, message } = (error ?? {}) as Error;
    const detail = error instanceof Yup.ValidationError ? `invalid field ${error.path}` : message;
    console.error(`${context}: ${name}: ${detail}`);
}

// Mensagem que pode voltar ao cliente no cadastro
function registerErrorMessage(error: unknown): string {
    if (error instanceof Yup.ValidationError || error instanceof UserAlreadyExistsError)
        return error.message;

    const { name, message } = (error ?? {}) as Error;

    if (name === 'UsernameExistsException')
        return new UserAlreadyExistsError().message;

    if (name === 'InvalidPasswordException')
        return message;

    logError('Error creating user', error);
    return 'Unexpected error';
}

export class UserController {
    private userService: UserService;
    private userValidator: UserValidator;

    constructor() {
        this.userService = new UserService(new UserRepository());
        this.userValidator = new UserValidator();
    }

    public async login(ctx: any) {
        const { email, password } = ctx.request.body as LoginUserRequestBody;

        try {
            await this.userValidator.loginUserValidator().validate(ctx.request.body);
            const result = await this.userService.loginAsync({ email, password })
            ctx.body = { message: 'Authenticated',  jwtToken: result};
        } catch (error) {
            logError('Authentication failed', error);
            ctx.status = 401;
            ctx.body = { message: 'Authentication failed' };
        }
    }

    public async register(ctx: any) {
        const { name, email, password } = ctx.request.body as RegisterUserRequestBody;

        try {
            await this.userValidator.createUserValidator().validate(ctx.request.body);
            const result = await this.userService.createUserAsync({ name, email, password });
            ctx.body = { message: 'User created successfully!', user: result };
        } catch (error) {
            ctx.status = 400;
            ctx.body = { message: 'Error creating user', error: registerErrorMessage(error) };
        }
    }
}