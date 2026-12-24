import { LoginUserRequestBody } from "../../../entity/LoginUserRequestBody";
import { RegisterUserRequestBody } from "../../../entity/RegisterUserRequestBody";
import { CognitoAuthService } from '../../../services/CognitoAuthService';
import { IUserService } from "../../../interfaces/IUserService";
import { IUserRepository } from "../../../interfaces/IUserRepository";
import { RoleType } from "../../../enums/RoleType";

export class UserAlreadyExistsError extends Error {
    constructor() {
        super("User email already exists!");
        this.name = "UserAlreadyExistsError";
    }
}

export class UserService implements IUserService{
    private readonly cognitoAuthService: CognitoAuthService;

    constructor(private readonly userRepository: IUserRepository) {
        this.cognitoAuthService = new CognitoAuthService();
    };

    async loginAsync(user: LoginUserRequestBody): Promise<string> {
        const session = await this.cognitoAuthService.authenticateUser(user.email, user.password);

        return session.idToken.jwtToken;
    };

    async createUserAsync(user: RegisterUserRequestBody): Promise<string> {
        await this.checkUserExistsAsync(user.email);

        const session = await this.cognitoAuthService.createUser(user.name, user.email, user.password);

        // o cadastro público nunca escolhe o cargo
        await this.userRepository.createUserAsync(user.name, user.email, RoleType.User);

        return session.user.username;
    };

    private async checkUserExistsAsync(email: string): Promise<void> {
        const user = await this.userRepository.findUserByEmailAsync(email);

        if (user)
            throw new UserAlreadyExistsError();
    }
}